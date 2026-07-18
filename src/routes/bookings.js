const router = require('express').Router();
const { v4: uuid } = require('uuid');
const auth = require('../middleware/auth');
const bookings = [];
router.post('/', auth, (req, res) => {
  try {
    const { rideId, seats, paymentMethod, paymentRef } = req.body;
    const booking = { id: uuid(), ref: 'RM-' + Date.now().toString().slice(-8), passengerId: req.user.id, passengerName: req.user.fullName, rideId, seats: parseInt(seats), paymentMethod, paymentRef, status: 'confirmed', createdAt: new Date().toISOString() };
    bookings.push(booking);
    req.io?.to(rideId).emit('new_booking', booking);
    res.status(201).json({ success: true, booking });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
router.get('/my-bookings', auth, (req, res) => {
  res.json({ success: true, bookings: bookings.filter(b => b.passengerId === req.user.id) });
});
router.get('/:id', auth, (req, res) => {
  const booking = bookings.find(b => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  res.json({ success: true, booking });
});
router.patch('/:id/cancel', auth, (req, res) => {
  const booking = bookings.find(b => b.id === req.params.id && b.passengerId === req.user.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  booking.status = 'cancelled';
  res.json({ success: true });
});
module.exports = router;
