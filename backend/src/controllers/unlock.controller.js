/**
 * Unlock Controller
 * Manages the full container unlock lifecycle:
 *   Driver requests → Dispatcher approves → System unlocks
 */

const UnlockRequest = require("../models/UnlockRequest");
const Vehicle = require("../models/Vehicle");
const { isInsideCircularGeofence, getDefaultGeofence } = require("../utils/geofence");
const { createEventLog } = require("../services/eventLogger.service");
const { validateSession } = require("../services/biometric.service");
const logger = require("../utils/logger");

/**
 * POST /unlock/request
 * Driver submits a container unlock request (with GPS + biometric session)
 */
exports.requestUnlock = async (req, res) => {
  try {
    const { containerId, lat, lng, biometricSessionId } = req.body;
    const driver = req.user;

    // 1. Validate biometric session
    const biometricVerified = validateSession(biometricSessionId);
    if (!biometricVerified) {
      return res.status(403).json({ error: "Biometric session invalid or expired. Re-verify biometrics." });
    }

    // 2. Validate GPS geofence
    const fence = getDefaultGeofence();
    const geofenceResult = isInsideCircularGeofence(lat, lng, fence);
    if (!geofenceResult.inside) {
      await createEventLog({
        eventType: "UNLOCK_REQUEST",
        user: driver,
        containerId,
        details: { lat, lng, geofenceResult, reason: "Outside geofence" },
        outcome: "FAILURE",
        ipAddress: req.ip,
      });
      return res.status(403).json({
        error: `Unlock rejected: vehicle is ${geofenceResult.distance}m outside the geofence boundary.`,
        distanceFromBoundary: geofenceResult.distance,
      });
    }

    // 3. Check for pending requests for this container
    const existing = await UnlockRequest.findOne({
      containerId,
      status: "PENDING",
    });
    if (existing) {
      return res.status(409).json({
        error: "An unlock request for this container is already pending.",
        requestId: existing._id,
      });
    }

    // 4. Create the unlock request
    const unlockRequest = await UnlockRequest.create({
      driverId: driver._id,
      containerId,
      requestLocation: { lat, lng },
      geofenceStatus: geofenceResult,
      biometricVerified: true,
      biometricSessionId,
      status: "PENDING",
    });

    await createEventLog({
      eventType: "UNLOCK_REQUEST",
      user: driver,
      containerId,
      details: { requestId: unlockRequest._id, lat, lng, geofenceResult },
      outcome: "SUCCESS",
      ipAddress: req.ip,
    });

    logger.info(`Unlock request created: ${unlockRequest._id} by driver ${driver._id}`);
    res.status(201).json({
      message: "Unlock request submitted. Awaiting dispatcher approval.",
      requestId: unlockRequest._id,
      status: "PENDING",
    });
  } catch (err) {
    logger.error(`Unlock request error: ${err.message}`);
    res.status(500).json({ error: "Failed to submit unlock request." });
  }
};

/**
 * POST /unlock/approve
 * Dispatcher approves or rejects a pending unlock request
 */
exports.approveUnlock = async (req, res) => {
  try {
    const { requestId, action, notes } = req.body; // action: "APPROVE" | "REJECT"
    const dispatcher = req.user;

    const unlockRequest = await UnlockRequest.findById(requestId);
    if (!unlockRequest) {
      return res.status(404).json({ error: "Unlock request not found." });
    }
    if (unlockRequest.status !== "PENDING") {
      return res.status(409).json({ error: `Request already ${unlockRequest.status}.` });
    }

    if (action === "APPROVE") {
      unlockRequest.status = "APPROVED";
      unlockRequest.dispatcherId = dispatcher._id;
      unlockRequest.dispatcherNotes = notes || null;
      unlockRequest.resolvedAt = new Date();

      // Simulate unlock signal — update vehicle lock state in DB
      await Vehicle.findOneAndUpdate(
        { containerId: unlockRequest.containerId },
        { lockStatus: "UNLOCKED" },
        { upsert: false }
      );

      await unlockRequest.save();

      await createEventLog({
        eventType: "UNLOCK_APPROVED",
        user: dispatcher,
        containerId: unlockRequest.containerId,
        details: { requestId, notes },
        outcome: "SUCCESS",
        ipAddress: req.ip,
      });

      return res.json({
        message: "Container unlock approved. Unlock signal sent.",
        status: "APPROVED",
        unlockSignal: { containerId: unlockRequest.containerId, action: "UNLOCK", timestamp: new Date().toISOString() },
      });
    } else if (action === "REJECT") {
      unlockRequest.status = "REJECTED";
      unlockRequest.dispatcherId = dispatcher._id;
      unlockRequest.dispatcherNotes = notes || "No reason provided.";
      unlockRequest.resolvedAt = new Date();
      await unlockRequest.save();

      await createEventLog({
        eventType: "UNLOCK_REJECTED",
        user: dispatcher,
        containerId: unlockRequest.containerId,
        details: { requestId, notes },
        outcome: "FAILURE",
        ipAddress: req.ip,
      });

      return res.json({ message: "Unlock request rejected.", status: "REJECTED" });
    }

    res.status(400).json({ error: 'Invalid action. Use "APPROVE" or "REJECT".' });
  } catch (err) {
    logger.error(`Approve unlock error: ${err.message}`);
    res.status(500).json({ error: "Failed to process unlock decision." });
  }
};

/**
 * GET /unlock/requests
 * Dispatcher/Admin: view all pending unlock requests
 */
exports.listRequests = async (req, res) => {
  try {
    const { status = "PENDING", limit = 20, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const requests = await UnlockRequest.find({ status })
      .populate("driverId", "name email")
      .populate("dispatcherId", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await UnlockRequest.countDocuments({ status });

    res.json({ total, page: parseInt(page), limit: parseInt(limit), requests });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch unlock requests." });
  }
};

/**
 * GET /unlock/status/:requestId
 * Driver checks the status of their unlock request
 */
exports.getRequestStatus = async (req, res) => {
  try {
    const request = await UnlockRequest.findById(req.params.requestId)
      .populate("driverId", "name")
      .populate("dispatcherId", "name");

    if (!request) return res.status(404).json({ error: "Request not found." });

    res.json({ request });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch request status." });
  }
};
