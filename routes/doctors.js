const router = require('express').Router();
const User = require('../mango/User');
const Appointment = require('../mango/Appointment');
const { auth } = require('../middleware/auth');
const SLOTS = require('../constants/appointmentSlots');

router.get('/', auth, async (req, res) => {
  const { q, specialization } = req.query;
  const f = { role: 'doctor' };
  if (q) f.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (specialization) f.specialization = new RegExp(specialization.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  res.json(await User.find(f).select('name specialization experience fee isDemo'));
});

router.get('/:id/slots', auth, async (req, res) => {
  const taken = await Appointment.find({ doctor: req.params.id, date: req.query.date, status: { $in: ['pending', 'confirmed'] } });
  const t = taken.map((a) => a.slot);
  res.json(SLOTS.filter((s) => !t.includes(s)));
});
module.exports = router;
