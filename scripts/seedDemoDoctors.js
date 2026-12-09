require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../mango/User');

// These are fictional demo profiles for software testing, not real clinicians.
// Contact details intentionally say DEMO ONLY and must never be used for care.
const specialties = [
  ['Cardiology', 700, 12],
  ['Dermatology', 600, 9],
  ['Family Medicine', 400, 15],
  ['Pediatrics', 500, 11],
  ['Orthopedics', 800, 14],
  ['Neurology', 900, 10],
  ['ENT', 550, 8],
  ['Ophthalmology', 650, 13],
  ['Gynecology', 750, 12],
  ['Gastroenterology', 850, 16],
  ['Dentistry', 450, 7],
  ['Psychiatry', 700, 10],
  ['Endocrinology', 800, 11],
  ['Pulmonology', 750, 12],
  ['Nephrology', 850, 14],
  ['Urology', 800, 13],
  ['Oncology', 1000, 16],
  ['Radiology', 900, 12],
  ['Physiotherapy', 500, 8],
  ['Nutrition', 450, 7],
  ['Rheumatology', 850, 13],
  ['General Surgery', 900, 15],
  ['Plastic Surgery', 1200, 14],
  ['Infectious Disease', 800, 12],
  [' geriatrics'.trim(), 650, 10],
  ['Sports Medicine', 700, 9],
  ['Allergy and Immunology', 750, 11],
  ['Hematology', 900, 14],
  ['Anesthesiology', 950, 15],
  ['Emergency Medicine', 700, 10]
];

const names = [
  'Aarav Mehta','Ananya Iyer','Rohan Kumar','Meera Nair','Vikram Rao',
  'Diya Sharma','Arjun Menon','Kavya Reddy','Ishita Das','Neel Joshi',
  'Sara Thomas','Kabir Singh','Priya Nambiar','Aditya Krishnan','Nisha Patel',
  'Rahul Verma','Sanjana Bose','Karthik Raj','Divya Srinivasan','Manoj Pillai',
  'Aditi Kapoor','Varun Shah','Keerthana Ravi','Siddharth Jain','Pooja Menon',
  'Harish Kumar','Lavanya Das','Ritesh Nair','Maya Krishnan','Gautam Rao'
];

const legacyEmails = [
  'demo.cardiology@medibook.test',
  'demo.dermatology@medibook.test',
  'demo.familymedicine@medibook.test',
  'demo.pediatrics@medibook.test',
  'demo.orthopedics@medibook.test',
  'demo.neurology@medibook.test',
  'demo.ent@medibook.test',
  'demo.ophthalmology@medibook.test',
  'demo.gynecology@medibook.test',
  'demo.gastroenterology@medibook.test',
  'demo.dentistry@medibook.test',
  'demo.psychiatry@medibook.test'
];

const demoDoctors = names.map((name, index) => {
  const [specialization, fee, experience] = specialties[index];
  return {
    name,
    email: legacyEmails[index] || `demo.doctor${String(index + 1).padStart(2, '0')}@medibook.test`,
    specialization,
    experience,
    fee,
    phone: 'DEMO ONLY — no real contact number',
    clinicAddress: 'MediBook Demo Clinic · Sample location',
    availability: [
      { day: 'Monday-Friday', startTime: '09:00', endTime: '17:00' },
      { day: 'Saturday', startTime: '09:00', endTime: '13:00' }
    ]
  };
});

async function seedDemoDoctors() {
  const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);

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
    } else {
      await User.create({
        ...doctor,
        password: passwordHash,
        role: 'doctor',
        isDemo: true,
        isVerified: false
      });
    }
  }

  console.log(`MediBook: ${demoDoctors.length} fictional demo doctor profiles are ready.`);
}

if (require.main === module) {
  connectDB()
    .then(seedDemoDoctors)
    .then(() => mongoose.disconnect())
    .catch(async (error) => {
      console.error('Demo doctor seeding failed:', error.message);
      await mongoose.disconnect().catch(() => {});
      process.exitCode = 1;
    });
}

module.exports = seedDemoDoctors;
