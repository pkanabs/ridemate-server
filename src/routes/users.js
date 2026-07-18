const router = require('express').Router();
const auth   = require('../middleware/auth');

router.get('/profile', auth, (req, res) => {
  res.json({ success: true, user: req.user });
});

router.patch('/profile', auth, (req, res) => {
  const { fullName, phone, bio } = req.body;
  if (fullName) req.user.fullName = fullName;
  if (phone)    req.user.phone    = phone;
  if (bio)      req.user.bio      = bio;
  res.json({ success: true, user: req.user });
});

module.exports = router;
