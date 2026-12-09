require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../mango/User');

const demoDoctors = [
  { name: 'Demo Cardiology Doctor', email: 'demo.cardiology@medibook.test', specialization: 'Cardiology' },
  { name: 'Demo Dermatology Doctor', email: 'demo.dermatology@medibook.test', specialization: 'Dermatology' },
  { name: 'Demo Family Medicine Doctor', email: 'demo.familymedicine@medibook.test', specialization: 'Family Medicine' }
];

async function seedDemoDoctors() {
  await connectDB();

  try {
    for (const doctor of demoDoctors) {
      const existing = await User.findOne({ email: doctor.email }).select('_id role isDemo');
      if (existing) {
        if (existing.role === 'doctor' && existing.isDemo) {
          console.log(`Already seeded: ${doctor.name}`);
          continue;
        }
        throw new Error(`Refusing to overwrite the existing account ${doctor.email}`);
      }

      const password = crypto.randomBytes(32).toString('hex');
      await User.create({
        ...doctor,
        password: await bcrypt.hash(password, 10),
        role: 'doctor',
        isDemo: true
      });
      console.log(`Added: ${doctor.name}`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoDoctors().catch((error) => {
  console.error('Demo doctor seeding failed:', error.message);
  process.exitCode = 1;
});
