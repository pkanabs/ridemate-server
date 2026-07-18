const router = require('express').Router();
const auth = require('../middleware/auth');
const locations = {};
router.post('/update', auth, (req, res) => {
  const { rideId, lat, lng, heading, speed } = req.body;
  const location = { userId: req.user.id, rideId, lat, lng, heading, speed, timestamp: new Date().toISOString() };
  locations[rideId] = location;
  req.io?.to('ride_' + rideId).emit('location_update', location);
  res.json({ success: true });
});
router.get('/:rideId', auth, (req, res) => {
  const location = locations[req.params.rideId];
  if (!location) return res.status(404).json({ error: 'No location data' });
  res.json({ success: true, location });
});
module.exports = router;
