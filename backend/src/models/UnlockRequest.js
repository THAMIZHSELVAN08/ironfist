/**
 * Unlock Request Model
 * Tracks container unlock requests through their full lifecycle:
 * PENDING → APPROVED / REJECTED → UNLOCKED
 */

const mongoose = require("mongoose");

const unlockRequestSchema = new mongoose.Schema(
  {
    // The driver who initiated the unlock request
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // The dispatcher who approved/rejected
    dispatcherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    containerId: {
      type: String,
      required: [true, "Container ID is required"],
    },
    // GPS location at the time of request
    requestLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    // Geofence validation result
    geofenceStatus: {
      inside: { type: Boolean, default: false },
      distanceFromCenter: { type: Number, default: null }, // meters
    },
    // Biometric verification reference
    biometricVerified: {
      type: Boolean,
      default: false,
    },
    biometricSessionId: {
      type: String,
      default: null,
    },
    // Request lifecycle status
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "UNLOCKED", "EXPIRED"],
      default: "PENDING",
    },
    // Notes from dispatcher (approval/rejection reason)
    dispatcherNotes: {
      type: String,
      default: null,
    },
    // When the final action was taken
    resolvedAt: {
      type: Date,
      default: null,
    },
    // Blockchain transaction hash for tamper-proof audit trail
    blockchainTxHash: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// Index for efficient queries by driver and status
unlockRequestSchema.index({ driverId: 1, status: 1 });
unlockRequestSchema.index({ createdAt: -1 });

module.exports = mongoose.model("UnlockRequest", unlockRequestSchema);
