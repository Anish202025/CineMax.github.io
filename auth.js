const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database');

const JWT_SECRET = process.env.JWT_SECRET || 'bookingapp_secret_key_2024';

// Middleware: verify token
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Token required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email, password required' });

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const result = db.prepare(
      'INSERT INTO users (name, email, password, phone) VALUES (?, ?, ?, ?)'
    ).run(name, email, hashed, phone || null);

    const token = jwt.sign({ id: result.lastInsertRowid, email, role: 'user' }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ success: true, message: 'Registered successfully', token, user: { id: result.lastInsertRowid, name, email } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(400).json({ success: false, message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ success: false, message: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      success: true, token,
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/profile
router.get('/profile', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, name, email, phone, avatar, role, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, user });
});

// PUT /api/auth/profile
router.put('/profile', authMiddleware, (req, res) => {
  const { name, phone } = req.body;
  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(name, phone, req.user.id);
  res.json({ success: true, message: 'Profile updated' });
});

// GET /api/auth/my-bookings
router.get('/my-bookings', authMiddleware, (req, res) => {
  const movieBookings = db.prepare(`
    SELECT mb.*, m.title, m.poster, s.show_date, s.show_time, s.hall
    FROM movie_bookings mb
    JOIN shows s ON mb.show_id = s.id
    JOIN movies m ON s.movie_id = m.id
    WHERE mb.user_id = ? ORDER BY mb.booked_at DESC
  `).all(req.user.id);

  const foodOrders = db.prepare(
    'SELECT * FROM food_orders WHERE user_id = ? ORDER BY ordered_at DESC'
  ).all(req.user.id);

  const hotelBookings = db.prepare(`
    SELECT hb.*, hr.room_type, hr.price_per_night, h.name as hotel_name, h.location
    FROM hotel_bookings hb
    JOIN hotel_rooms hr ON hb.room_id = hr.id
    JOIN hotels h ON hr.hotel_id = h.id
    WHERE hb.user_id = ? ORDER BY hb.booked_at DESC
  `).all(req.user.id);

  res.json({ success: true, movieBookings, foodOrders, hotelBookings });
});

module.exports = router;
module.exports.authMiddleware = authMiddleware;
