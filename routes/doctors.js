const router = require('express').Router();
const mongoose = require('mongoose');
const User = require('../mango/User');
const Appointment = require('../mango/Appointment');
const { auth } = require('../middleware/auth');
const SLOTS = require('../constants/appointmentSlots');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

router.get('/', auth, async (req, res) => {
  try {
    const { q, specialization } = req.query;
    const filter = { role: 'doctor' };

    if (q?.trim()) filter.name = new RegExp(escapeRegex(q.trim()), 'i');
    if (specialization?.trim()) {
      filter.specialization = new RegExp(escapeRegex(specialization.trim()), 'i');
    }

    const doctors = await User.find(filter)
      .select('name specialization experience fee phone isDemo clinicAddress availability')
      .sort({ isDemo: 1, name: 1 })
      .lean();

    return res.json(doctors);
  } catch (error) {
    console.error('Load doctors error:', error);
    return res.status(500).json({ message: 'Unable to load doctors right now.' });
  }
});

router.get('/:id/slots', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid doctor selected.' });
    }
    if (!isValidDate(date)) {
      return res.status(400).json({ message: 'Choose a valid appointment date.' });
    }

    const doctor = await User.findOne({ _id: id, role: 'doctor' })
      .select('availability')
      .lean();
    if (!doctor) return res.status(404).json({ message: 'Doctor not found.' });

    const today = new Date().toISOString().slice(0, 10);
    if (date < today) {
      return res.status(400).json({ message: 'Choose today or a future date.' });
    }

    const weekday = new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
    const schedule = doctor.availability || [];
    const daySchedule = schedule.find((item) =>
      item.day === weekday ||
      (item.day === 'Monday-Friday' && !['Saturday', 'Sunday'].includes(weekday)) ||
      (item.day === 'Weekdays' && !['Saturday', 'Sunday'].includes(weekday))
    );

    let daySlots = SLOTS;
    if (schedule.length && !daySchedule) return res.json([]);
    if (daySchedule) {
      daySlots = SLOTS.filter((slot) =>
        slot >= daySchedule.startTime && slot < daySchedule.endTime
      );
    }

    const booked = await Appointment.find({
      doctor: id,
      date,
      status: { $in: ['pending', 'confirmed'] }
    }).select('slot').lean();

    const bookedSlots = new Set(booked.map((appointment) => appointment.slot));
    return res.json(daySlots.filter((slot) => !bookedSlots.has(slot)));
  } catch (error) {
    console.error('Load appointment slots error:', error);
    return res.status(500).json({ message: 'Unable to load available times.' });
  }
});

module.exports = router;
