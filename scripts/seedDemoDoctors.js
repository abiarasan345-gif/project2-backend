require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../mango/User');

// Fictional test accounts only. Replace these with verified provider accounts
// before using MediBook with real patients.
const demoDoctors = [
  { name: 'Aarav Mehta', email: 'demo.cardiology@medibook.test', specialization: 'Cardiology', experience: 12, fee: 700 },
  { name: 'Ananya Iyer', email: 'demo.dermatology@medibook.test', specialization: 'Dermatology', experience: 9, fee: 600 },
  { name: 'Rohan Kumar', email: 'demo.familymedicine@medibook.test', specialization: 'Family Medicine', experience: 15, fee: 400 },
  { name: 'Meera Nair', email: 'demo.pediatrics@medibook.test', specialization: 'Pediatrics', experience: 11, fee: 500 },
  { name: 'Vikram Rao', email: 'demo.orthopedics@medibook.test', specialization: 'Orthopedics', experience: 14, fee: 800 },
  { name: 'Diya Sharma', email: 'demo.neurology@medibook.test', specialization: 'Neurology', experience: 10, fee: 900 },
  { name: 'Arjun Menon', email: 'demo.ent@medibook.test', specialization: 'ENT', experience: 8, fee: 550 },
  { name: 'Kavya Reddy', email: 'demo.ophthalmology@medibook.test', specialization: 'Ophthalmology', experience: 13, fee: 650 },
  { name: 'Ishita Das', email: 'demo.gynecology@medibook.test', specialization: 'Gynecology', experience: 12, fee: 750 },
  { name: 'Neel Joshi', email: 'demo.gastroenterology@medibook.test', specialization: 'Gastroenterology', experience: 16, fee: 850 },
  { name: 'Sara Thomas', email: 'demo.dentistry@medibook.test', specialization: 'Dentistry', experience: 7, fee: 450 },
  { name: 'Kabir Singh', email: 'demo.psychiatry@medibook.test', specialization: 'Psychiatry', experience: 10, fee: 700 }
];

async function seedDemoDoctors() {
  await connectDB();

  try {
    for (const doctor of demoDoctors) {
      const existing = await User.findOne({ email: doctor.email }).select('_id role isDemo');

      if (existing) {
        if (existing.role !== 'doctor' || !existing.isDemo) {
          throw new Error(`Refusing to overwrite the existing non-demo account ${doctor.email}`);
        }

        await User.updateOne(
          { _id: existing._id },
          { $set: { ...doctor, role: 'doctor', isDemo: true } }
        );
        console.log(`Updated demo profile: Dr. ${doctor.name}`);
        continue;
      }

      const password = crypto.randomBytes(32).toString('hex');
      await User.create({
        ...doctor,
        password: await bcrypt.hash(password, 10),
        role: 'doctor',
        isDemo: true,
        clinicAddress: 'MediBook Demo Clinic'
      });
      console.log(`Added demo profile: Dr. ${doctor.name}`);
    }

    console.log(`Demo doctor seeding complete. ${demoDoctors.length} profiles are available for testing.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoDoctors().catch((error) => {
  console.error('Demo doctor seeding failed:', error.message);
  process.exitCode = 1;
});
