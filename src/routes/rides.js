const router = require('express').Router();
const { v4: uuid } = require('uuid');
const auth = require('../middleware/auth');
const rides = [];
router.post('/', auth, (req, res) => {
  try {
    const { from, fromFull, fromLat, fromLng, to, toFull, toLat, toLng, date, depTime, seats, pricePerSeat, car, carColour, reg, tags } = req.body;
    const ride = { id: uuid(), driverId: req.user.id, driverName: req.user.fullName, driverRating: req.user.rating || 5.0, driverTrips: req.user.totalTrips || 0, driverVerified: req.user.verified || false, from, fromFull, fromLat: fromLat || 51.5074, fromLng: fromLng || -0.1278, to, toFull, toLat: toLat || 53.4808, toLng: toLng || -2.2426, date, depTime, seats, seatsAvailable: seats, pricePerSeat, car, carColour, reg, tags: tags || [], status: 'active', bookings: [], createdAt: new Date().toISOString() };
    rides.push(ride);
    res.status(201).json({ success: true, ride });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
router.get('/search', (req, res) => {
  try {
    const { from, to, date, seats = 1 } = req.query;
    let results = rides.filter(r => r.status === 'active' && r.seatsAvailable >= parseInt(seats));
    if (from) results = results.filter(r => r.from.toLowerCase().includes(from.toLowerCase()));
    if (to) results = results.filter(r => r.to.toLowerCase().includes(to.toLowerCase()));
    if (date) results = results.filter(r => r.date === date);
    res.json({ success: true, rides: results, count: results.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
router.get('/driver/my-rides', auth, (req, res) => {
  res.json({ success: true, rides: rides.filter(r => r.driverId === req.user.id) });
});
router.get('/:id', (req, res) => {
  const ride = rides.find(r => r.id === req.params.id);
  if (!ride) return res.status(404).json({ error: 'Ride not found' });
  res.json({ success: true, ride });
});
router.patch('/:id/cancel', auth, (req, res) => {
  const ride = rides.find(r => r.id === req.params.id && r.driverId === req.user.id);
  if (!ride) return res.status(404).json({ error: 'Ride not found' });
  ride.status = 'cancelled';
  res.json({ success: true });
});
module.exports = router;
