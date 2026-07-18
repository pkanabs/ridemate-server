const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { v4: uuid } = require('uuid');

// In-memory store (replace with DB in production)
const users = [];

function generateToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '30d' });
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { fullName, email, phone, password, role } = req.body;
    if (!fullName || !email || !password) return res.status(400).json({ error: 'Missing required fields' });
    if (users.find(u => u.email === email)) return res.status(400).json({ error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 12);
    const user = {
      id: uuid(), fullName, email, phone, role: role || 'passenger',
      password: hash, rating: 5.0, totalTrips: 0, co2Saved: 0,
      verified: false, walletBalance: 0, createdAt: new Date().toISOString()
    };
    users.push(user);
    const token = generateToken(user);
    const { password: _, ...safe } = user;
    res.status(201).json({ success: true, token, user: safe });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const user = users.find(u => u.email === email);
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });
    if (role && user.role !== role) user.role = role;
    const token = generateToken(user);
    const { password: _, ...safe } = user;
    res.json({ success: true, token, user: safe });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Verify token
router.get('/me', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = users.find(u => u.id === decoded.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { password: _, ...safe } = user;
    res.json({ success: true, user: safe });
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
