/**
 * Event Logger Service
 * Central service that:
 *  1. Hashes the log data (SHA-256)
 *  2. Stores full log in MongoDB
 *  3. Submits hash to blockchain asynchronously
 */

const EventLog = require("../models/EventLog");
const blockchainService = require("./blockchain.service");
const { generateHash } = require("../utils/crypto");
const logger = require("../utils/logger");

/**
 * Create a new event log entry
 * @param {object} params
 * @param {string} params.eventType - One of the EventLog enum values
 * @param {object} params.user - The req.user object (optional)
 * @param {string} params.containerId - Container ID (optional)
 * @param {object} params.details - Arbitrary event payload
 * @param {string} params.outcome - SUCCESS | FAILURE | WARNING | INFO
 * @param {string} params.ipAddress - Client IP
 * @returns {Promise<EventLog>} The saved log document
 */
const createEventLog = async ({
  eventType,
  user = null,
  containerId = null,
  details = {},
  outcome = "INFO",
  ipAddress = null,
}) => {
  try {
    // Build the data payload to be hashed
    const logPayload = {
      eventType,
      userId: user?._id?.toString() || null,
      userRole: user?.role || null,
      containerId,
      details,
      outcome,
      timestamp: new Date().toISOString(),
    };

    const dataHash = generateHash(logPayload);

    // Persist full log to MongoDB
    const eventLog = await EventLog.create({
      eventType,
      userId: user?._id || null,
      userRole: user?.role || null,
      containerId,
      details,
      outcome,
      dataHash,
      ipAddress,
    });

    // Submit hash to blockchain in background (non-blocking)
    setImmediate(async () => {
      try {
        const txHash = await blockchainService.logEvent(dataHash, eventType);
        if (txHash) {
          await EventLog.findByIdAndUpdate(eventLog._id, {
            blockchainTxHash: txHash,
            blockchainConfirmed: true,
          });
        }
      } catch (err) {
        logger.error(`Background blockchain log failed: ${err.message}`);
      }
    });

    return eventLog;
  } catch (err) {
    // Never let logging failures crash the main flow
    logger.error(`Event log creation failed: ${err.message}`);
    return null;
  }
};

module.exports = { createEventLog };
