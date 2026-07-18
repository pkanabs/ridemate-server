const router = require('express').Router();
const { v4: uuid } = require('uuid');
const auth = require('../middleware/auth');
const ratings = [];
router.post('/', auth, (req, res) => {
  const { rideId, rateeId, score, tags, comment } = req.body;
  if (score < 1 || score > 5) return res.status(400).json({ error: 'Score must be 1-5' });
  const rating = { id: uuid(), raterId: req.user.id, raterName: req.user.fullName, rateeId, rideId, score, tags: tags || [], comment, createdAt: new Date().toISOString() };
  ratings.push(rating);
  res.status(201).json({ success: true, rating });
});
router.get('/user/:userId', (req, res) => {
  const userRatings = ratings.filter(r => r.rateeId === req.params.userId);
  const avg = userRatings.length ? (userRatings.reduce((s, r) => s + r.score, 0) / userRatings.length).toFixed(1) : 5.0;
  res.json({ success: true, average: parseFloat(avg), count: userRatings.length, ratings: userRatings });
});
module.exports = router;
