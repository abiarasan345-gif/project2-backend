
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },

  password: {
    type: String,
    required: true,
    minlength: 6
  },

  phone: {
    type: String,
    default: ''
  },

  role: {
    type: String,
    enum: ['patient', 'doctor'],
    default: 'patient'
  },

  specialization: String,
  experience: Number,
  fee: Number,

  clinicAddress: String,

  availability: [{
    day: String,
    startTime: String,
    endTime: String
  }],

  isVerified: {
    type: Boolean,
    default: false
  },

  isDemo: {
    type: Boolean,
    default: false
  }

}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
