/**
 * GPS Controller
 * Handles live GPS updates, geofence validation, and AI anomaly analysis
 */

const GpsLocation = require("../models/GpsLocation");
const Vehicle = require("../models/Vehicle");
const { isInsideCircularGeofence, getDefaultGeofence } = require("../utils/geofence");
const { analyzeAnomaly } = require("../services/ai.service");
const { createEventLog } = require("../services/eventLogger.service");
const logger = require("../utils/logger");

/**
 * POST /gps/update
 * Driver submits a real-time GPS coordinate
 */
exports.updateLocation = async (req, res) => {
  try {
    const { containerId, lat, lng, speed = 0, heading = 0 } = req.body;
    const driver = req.user;

    // 1. Geofence check
    const fence = getDefaultGeofence();
    const geofenceResult = isInsideCircularGeofence(lat, lng, fence);

    // 2. Store GPS point in MongoDB
    const gpsPoint = await GpsLocation.create({
      driverId: driver._id,
      containerId,
      lat,
      lng,
      speed,
      heading,
      insideGeofence: geofenceResult.inside,
      anomalyStatus: "PENDING",
    });

    // 3. Update vehicle's last known location
    await Vehicle.findOneAndUpdate(
      { containerId },
      { lastLocation: { lat, lng, updatedAt: new Date() } },
      { upsert: false }
    );

    // 4. If outside geofence, log breach alert
    if (!geofenceResult.inside) {
      await createEventLog({
        eventType: "GEOFENCE_BREACH",
        user: driver,
        containerId,
        details: { lat, lng, distanceFromCenter: geofenceResult.distance },
        outcome: "WARNING",
        ipAddress: req.ip,
      });
      logger.warn(`Geofence breach by container ${containerId} at (${lat}, ${lng})`);
    }

    // 5. Async AI anomaly check — don't block GPS response
    setImmediate(async () => {
      try {
        const anomaly = await analyzeAnomaly({
          lat, lng, speed,
          containerId,
          timestamp: new Date().toISOString(),
        });

        await GpsLocation.findByIdAndUpdate(gpsPoint._id, {
          anomalyStatus: anomaly.status,
          anomalyDetails: anomaly.reason,
        });

        if (anomaly.status === "ANOMALY") {
          await createEventLog({
            eventType: "ANOMALY_DETECTED",
            user: driver,
            containerId,
            details: { lat, lng, speed, reason: anomaly.reason, score: anomaly.score },
            outcome: "WARNING",
          });
          logger.warn(`Anomaly detected for container ${containerId}: ${anomaly.reason}`);
        }
      } catch (err) {
        logger.error(`Async anomaly check failed: ${err.message}`);
      }
    });

    await createEventLog({
      eventType: "GPS_UPDATE",
      user: driver,
      containerId,
      details: { lat, lng, speed, insideGeofence: geofenceResult.inside },
      outcome: "SUCCESS",
      ipAddress: req.ip,
    });

    res.json({
      message: "GPS location updated",
      locationId: gpsPoint._id,
      insideGeofence: geofenceResult.inside,
      distanceFromCenter: geofenceResult.distance,
      ...((!geofenceResult.inside) && { alert: "Vehicle is outside designated geofence!" }),
    });
  } catch (err) {
    logger.error(`GPS update error: ${err.message}`);
    res.status(500).json({ error: "Failed to update GPS location." });
  }
};

/**
 * GET /gps/live/:containerId
 * Get the latest GPS location for a specific container
 */
exports.getLiveLocation = async (req, res) => {
  try {
    const latest = await GpsLocation.findOne({ containerId: req.params.containerId })
      .sort({ createdAt: -1 })
      .populate("driverId", "name email");

    if (!latest) return res.status(404).json({ error: "No GPS data found for this container." });

    res.json({ location: latest });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch location." });
  }
};

/**
 * GET /gps/history/:containerId
 * Get GPS history for a container (paginated)
 */
exports.getLocationHistory = async (req, res) => {
  try {
    const { limit = 50, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const history = await GpsLocation.find({ containerId: req.params.containerId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await GpsLocation.countDocuments({ containerId: req.params.containerId });

    res.json({ total, history });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch GPS history." });
  }
};

/**
 * GET /gps/all
 * Get latest position for ALL active vehicles (dashboard map view)
 */
exports.getAllLiveLocations = async (req, res) => {
  try {
    // MongoDB aggregation: get the latest GPS point per containerId
    const latest = await GpsLocation.aggregate([
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$containerId", doc: { $first: "$$ROOT" } } },
      { $replaceRoot: { newRoot: "$doc" } },
    ]);

    res.json({ count: latest.length, locations: latest });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch all locations." });
  }
};
