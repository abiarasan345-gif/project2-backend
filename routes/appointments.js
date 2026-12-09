const router = require('express').Router();
const mongoose = require('mongoose');
const Appointment = require('../mango/Appointment');
const User = require('../mango/User');
const { auth, role } = require('../middleware/auth');
const SLOTS = require('../constants/appointmentSlots');

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

router.post('/', auth, role('patient'), async (req, res) => {
  try {
    const { doctor, date, slot, reason } = req.body || {};

    if (!doctor || !date || !slot || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ message: 'Doctor, date, time and reason are required.' });
    }
    if (!mongoose.isValidObjectId(doctor)) {
      return res.status(400).json({ message: 'Please select a valid doctor.' });
    }
    if (!isValidDate(date)) {
      return res.status(400).json({ message: 'Please choose a valid appointment date.' });
    }
    if (date < new Date().toISOString().slice(0, 10)) {
      return res.status(400).json({ message: 'Please choose today or a future date.' });
    }
    if (!SLOTS.includes(slot)) {
      return res.status(400).json({ message: 'The selected appointment time is invalid.' });
    }
    if (reason.trim().length > 1000) {
      return res.status(400).json({ message: 'The reason must be 1000 characters or fewer.' });
    }

    const patientPhone = req.user.phone?.trim();
    if (!patientPhone) {
      return res.status(400).json({ message: 'Add a contact number to your profile before booking.' });
    }

    const doctorRecord = await User.findOne({ _id: doctor, role: 'doctor' }).select('availability');
    if (!doctorRecord) {
      return res.status(404).json({ message: 'This doctor is no longer available. Refresh the doctor list.' });
    }

    const weekday = new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
    const schedule = doctorRecord.availability || [];
    const daySchedule = schedule.find((item) =>
      item.day === weekday ||
      (item.day === 'Monday-Friday' && !['Saturday', 'Sunday'].includes(weekday)) ||
      (item.day === 'Weekdays' && !['Saturday', 'Sunday'].includes(weekday))
    );
    if (schedule.length && (!daySchedule || slot < daySchedule.startTime || slot >= daySchedule.endTime)) {
      return res.status(409).json({ message: 'This doctor is not available at the selected time. Choose another date or slot.' });
    }

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor,
      patientPhone,
      date,
      slot,
      reason: reason.trim(),
      status: 'pending'
    });

    const savedAppointment = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization phone fee clinicAddress isDemo')
      .populate('patient', 'name email phone');

    return res.status(201).json({
      message: 'Appointment saved in the database. This time slot is now reserved.',
      appointment: savedAppointment
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'That time was just booked. Please choose another available slot.' });
    }
    console.error('Create appointment error:', error);
    return res.status(500).json({ message: 'Your appointment could not be saved. Please try again.' });
  }
});

router.get('/mine', auth, async (req, res) => {
  try {
    const filter = req.user.role === 'doctor'
      ? { doctor: req.user._id }
      : { patient: req.user._id };

    const appointments = await Appointment.find(filter)
      .populate('doctor', 'name specialization phone fee clinicAddress isDemo')
      .populate('patient', 'name email phone')
      .sort({ date: 1, slot: 1 });

    return res.json(appointments);
  } catch (error) {
    console.error('Load appointments error:', error);
    return res.status(500).json({ message: 'Unable to load appointments right now.' });
  }
});

router.patch('/:id/status', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid appointment.' });
    }

    const { status } = req.body || {};
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found.' });

    const isDoctorOwner = req.user.role === 'doctor' &&
      String(appointment.doctor) === String(req.user._id);
    const isPatientOwner = req.user.role === 'patient' &&
      String(appointment.patient) === String(req.user._id);

    if (isDoctorOwner && ['confirmed', 'rejected', 'completed'].includes(status) &&
        ['pending', 'confirmed'].includes(appointment.status)) {
      if (status === 'completed' && appointment.status !== 'confirmed') {
        return res.status(400).json({ message: 'Confirm the appointment before marking the consultation completed.' });
      }
      appointment.status = status;
    } else if ((isPatientOwner || isDoctorOwner) && status === 'cancelled' &&
               ['pending', 'confirmed'].includes(appointment.status)) {
      appointment.status = 'cancelled';
    } else {
      return res.status(403).json({ message: 'You are not allowed to make this appointment change.' });
    }

    await appointment.save();
    await appointment.populate('doctor', 'name specialization phone fee clinicAddress isDemo');
    await appointment.populate('patient', 'name email phone');
    return res.json(appointment);
  } catch (error) {
    console.error('Update appointment status error:', error);
    return res.status(500).json({ message: 'Unable to update this appointment.' });
  }
});

module.exports = router;
