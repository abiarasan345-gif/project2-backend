
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({

  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  patientPhone: {
    type: String,
    required: true
  },

  date: {
    type: String,
    required: true
  },

  slot: {
    type: String,
    required: true
  },

  reason: {
    type: String,
    required: true,
    maxlength: 1000
  },

  status: {
    type: String,
    enum: [
      'pending',
      'confirmed',
      'rejected',
      'cancelled',
      'completed'
    ],
    default: 'pending'
  }

}, { timestamps: true });

appointmentSchema.index(
  { doctor: 1, date: 1, slot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'confirmed'] }
    }
  }
);

module.exports = mongoose.model(
  'Appointment',
  appointmentSchema
);
