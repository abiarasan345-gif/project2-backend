const router = require('express').Router();
const mongoose = require('mongoose');
const Appointment = require('../mango/Appointment');
const User = require('../mango/User');
const { auth, role } = require('../middleware/auth');
const SLOTS = require('../constants/appointmentSlots');

router.post('/', auth, role('patient'), async (req, res) => {
  try {
    const { doctor, date, slot, reason } = req.body;
    if (!doctor || !date || !slot || typeof reason !== 'string' || !reason.trim()) return res.status(400).json({ message: 'Doctor, date, slot and reason are required' });
    if (!mongoose.isValidObjectId(doctor)) return res.status(400).json({ message: 'Invalid doctor' });
    const doctorExists = await User.exists({ _id: doctor, role: 'doctor' });
    if (!doctorExists) return res.status(404).json({ message: 'Doctor not found' });
    const patientPhone = req.user.phone?.trim();
    if (!patientPhone) return res.status(400).json({ message: 'A contact number is required to book' });
    if (!SLOTS.includes(slot)) return res.status(400).json({ message: 'Invalid appointment slot' });
    if (new Date(date) < new Date(new Date().toDateString())) return res.status(400).json({ message: 'Pick a future date' });
    res.status(201).json(await Appointment.create({
      patient: req.user._id,
      doctor,
      patientPhone,
      date,
      slot,
      reason: reason.trim()
    }));
  } catch (e) {
    res.status(e.code === 11000 ? 409 : 500).json({ message: e.code === 11000 ? 'Slot already booked' : e.message });
  }
});

router.get('/mine', auth, async (req, res) => {
  const f = req.user.role === 'doctor' ? { doctor: req.user._id } : { patient: req.user._id };
  res.json(await Appointment.find(f).populate('doctor', 'name specialization').populate('patient', 'name email').sort({ date: 1, slot: 1 }));
});

router.patch('/:id/status', auth, async (req, res) => {
  const { status } = req.body;
  const a = await Appointment.findById(req.params.id);
  if (!a) return res.status(404).json({ message: 'Not found' });
  const isDoc = req.user.role === 'doctor' && String(a.doctor) === String(req.user._id);
  const isPat = req.user.role === 'patient' && String(a.patient) === String(req.user._id);
  if (isDoc && ['confirmed', 'rejected'].includes(status)) a.status = status;
  else if ((isPat || isDoc) && status === 'cancelled') a.status = status;
  else return res.status(403).json({ message: 'Not allowed' });
  await a.save();
  res.json(a);
});
module.exports = router;
