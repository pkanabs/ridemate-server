const router = require('express').Router();
const { v4: uuid } = require('uuid');
const auth = require('../middleware/auth');
const messages = [];
router.post('/', auth, (req, res) => {
  const { recipientId, bookingId, text } = req.body;
  const msg = { id: uuid(), senderId: req.user.id, senderName: req.user.fullName, recipientId, bookingId, text, read: false, createdAt: new Date().toISOString() };
  messages.push(msg);
  req.io?.to(recipientId).emit('new_message', msg);
  res.status(201).json({ success: true, message: msg });
});
router.get('/conversation/:userId', auth, (req, res) => {
  const conv = messages.filter(m => (m.senderId === req.user.id && m.recipientId === req.params.userId) || (m.senderId === req.params.userId && m.recipientId === req.user.id));
  res.json({ success: true, messages: conv });
});
router.get('/unread', auth, (req, res) => {
  const unread = messages.filter(m => m.recipientId === req.user.id && !m.read);
  res.json({ success: true, count: unread.length, messages: unread });
});
module.exports = router;
