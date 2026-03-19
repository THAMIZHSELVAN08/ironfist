const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Simple connection string (assumes default local config if not in env)
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/iron_fist';

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: { type: String, select: false },
  role: String,
  assignedContainerId: String,
  biometricId: String,
  faceEmbeddingId: String,
  isActive: Boolean,
});

const User = mongoose.model('User', userSchema);

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to DB');

    // Wipe existing
    await User.deleteMany({});
    
    // Hash password "password123"
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const users = [
      {
        name: 'Head Dispatcher',
        email: 'admin@ironfist.com',
        password: hashedPassword,
        role: 'admin',
        isActive: true
      },
      {
        name: 'Driver Alex',
        email: 'driver1@ironfist.com',
        password: hashedPassword,
        role: 'driver',
        assignedContainerId: 'C-8842',
        biometricId: 'FINGER_ALEX_1',
        faceEmbeddingId: 'FACE_ALEX_1',
        isActive: true
      },
      {
        name: 'Driver Sam',
        email: 'driver2@ironfist.com',
        password: hashedPassword,
        role: 'driver',
        assignedContainerId: 'C-109X',
        biometricId: 'FINGER_SAM_1',
        faceEmbeddingId: 'FACE_SAM_1',
        isActive: true
      }
    ];

    await User.insertMany(users);
    console.log('Seeded users:', users.map(u => u.email));
    
    mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
