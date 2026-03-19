const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/iron_fist';

/* ── Inline schemas (seed runs standalone, no server needed) ── */
const userSchema = new mongoose.Schema({
  name: String, email: String,
  password: { type: String, select: false },
  role: String, assignedContainerId: String,
  biometricId: String, faceEmbeddingId: String, isActive: Boolean,
});

const vehicleSchema = new mongoose.Schema({
  containerId: { type: String, unique: true },
  vehicleName: String, licensePlate: String,
  assignedDriverId: mongoose.Schema.Types.ObjectId,
  engineStatus: { type: String, default: 'STOPPED' },
  lockStatus:   { type: String, default: 'LOCKED'  },
  isActive:     { type: Boolean, default: true },
  lastLocation: { lat: Number, lng: Number, updatedAt: Date },
  requiresReauth: { type: Boolean, default: false },
  tamperDetected: { type: Boolean, default: false },
  jammingSuspected: { type: Boolean, default: false },
}, { timestamps: true });

const User    = mongoose.model('User',    userSchema);
const Vehicle = mongoose.model('Vehicle', vehicleSchema);

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to DB:', MONGODB_URI.split('@').pop());

    /* ── Wipe & reseed users ── */
    await User.deleteMany({});
    const salt = await bcrypt.genSalt(10);
    const hp   = await bcrypt.hash('password123', salt);

    const users = await User.insertMany([
      { name: 'Head Admin',       email: 'admin@ironfist.com',       password: hp, role: 'admin',      isActive: true },
      { name: 'Dispatcher Alpha', email: 'dispatch1@ironfist.com',   password: hp, role: 'dispatcher', isActive: true },
      { name: 'Dispatcher Beta',  email: 'dispatch2@ironfist.com',   password: hp, role: 'dispatcher', isActive: true },
      { name: 'Driver Alex',      email: 'driver1@ironfist.com',     password: hp, role: 'driver', assignedContainerId: 'C-8842', biometricId: 'FINGER_ALEX_1', faceEmbeddingId: 'FACE_ALEX_1', isActive: true },
      { name: 'Driver Sam',       email: 'driver2@ironfist.com',     password: hp, role: 'driver', assignedContainerId: 'C-109X', biometricId: 'FINGER_SAM_1',  faceEmbeddingId: 'FACE_SAM_1',  isActive: true },
      { name: 'Driver Priya',     email: 'driver3@ironfist.com',     password: hp, role: 'driver', assignedContainerId: 'C-38Z9', biometricId: 'FINGER_PRIYA_1',faceEmbeddingId: 'FACE_PRIYA_1',isActive: true },
    ]);
    console.log('✅ Users seeded:', users.map(u => u.email));

    const alexId  = users.find(u => u.email === 'driver1@ironfist.com')._id;
    const samId   = users.find(u => u.email === 'driver2@ironfist.com')._id;
    const priyaId = users.find(u => u.email === 'driver3@ironfist.com')._id;

    /* ── Wipe & reseed vehicles ── */
    await Vehicle.deleteMany({});
    const vehicles = await Vehicle.insertMany([
      {
        containerId: 'C-8842', vehicleName: 'Tata Prima 4028.S', licensePlate: 'TN-09-AB-1234',
        assignedDriverId: alexId,  engineStatus: 'RUNNING', lockStatus: 'LOCKED',
        lastLocation: { lat: 12.9716, lng: 77.5946, updatedAt: new Date() },
      },
      {
        containerId: 'C-109X', vehicleName: 'Ashok Leyland 2518', licensePlate: 'TN-11-CD-5678',
        assignedDriverId: samId,   engineStatus: 'STOPPED', lockStatus: 'UNLOCKED',
        lastLocation: { lat: 12.9850, lng: 77.6000, updatedAt: new Date() },
      },
      {
        containerId: 'C-38Z9', vehicleName: 'BharatBenz 3523',    licensePlate: 'TN-22-EF-9012',
        assignedDriverId: priyaId, engineStatus: 'RUNNING', lockStatus: 'LOCKED',
        lastLocation: { lat: 12.9102, lng: 77.5820, updatedAt: new Date() },
      },
    ]);
    console.log('✅ Vehicles seeded:', vehicles.map(v => v.containerId));

    console.log('\n── LOGIN CREDENTIALS ──────────────────────────────');
    console.log('Admin       : admin@ironfist.com       / password123');
    console.log('Dispatcher A: dispatch1@ironfist.com   / password123');
    console.log('Dispatcher B: dispatch2@ironfist.com   / password123  ← for dual-control');
    console.log('Driver 1    : driver1@ironfist.com     / password123  → C-8842');
    console.log('Driver 2    : driver2@ironfist.com     / password123  → C-109X');
    console.log('Driver 3    : driver3@ironfist.com     / password123  → C-38Z9');
    console.log('───────────────────────────────────────────────────\n');

    mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seed();
