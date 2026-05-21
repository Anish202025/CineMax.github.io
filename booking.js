const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { authMiddleware } = require('./auth');

function generateRef(prefix) {
  return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();
}

// POST /api/booking/movie - book movie tickets
router.post('/movie', authMiddleware, (req, res) => {
  const { showId, seatIds, offerCode } = req.body;
  if (!showId || !seatIds || seatIds.length === 0)
    return res.status(400).json({ success: false, message: 'Show and seats required' });

  const show = db.prepare('SELECT * FROM shows WHERE id = ?').get(showId);
  if (!show) return res.status(404).json({ success: false, message: 'Show not found' });

  const placeholders = seatIds.map(() => '?').join(',');
  const seats = db.prepare(`SELECT * FROM seats WHERE id IN (${placeholders})`).all(...seatIds);

  // Validate all available
  const unavailable = seats.filter(s => s.status !== 'available' && s.status !== 'held');
  if (unavailable.length > 0)
    return res.status(400).json({ success: false, message: 'Some seats unavailable' });

  let total = show.price * seatIds.length;

  // Apply offer
  if (offerCode) {
    const offer = db.prepare(
      "SELECT * FROM offers WHERE code = ? AND is_active = 1 AND (applies_to = 'all' OR applies_to = 'movie')"
    ).get(offerCode);
    if (offer && total >= offer.min_amount) {
      const disc = Math.min((total * offer.discount_pct) / 100, offer.max_discount);
      total -= disc;
    }
  }

  const bookingRef = generateRef('MOV');
  const seatNumbers = seats.map(s => s.seat_number).join(', ');

  const bookTx = db.transaction(() => {
    db.prepare(
      'INSERT INTO movie_bookings (booking_ref, user_id, show_id, seats, total_amount, payment_status) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(bookingRef, req.user.id, showId, seatNumbers, total, 'confirmed');

    db.prepare(`UPDATE seats SET status = 'booked' WHERE id IN (${placeholders})`).run(...seatIds);
  });
  bookTx();

  res.json({
    success: true,
    message: 'Booking confirmed!',
    booking: { ref: bookingRef, seats: seatNumbers, total, showTime: show.show_time, hall: show.hall }
  });
});

// GET /api/booking/movie/:ref - get booking details
router.get('/movie/:ref', authMiddleware, (req, res) => {
  const booking = db.prepare(`
    SELECT mb.*, m.title, m.poster, s.show_date, s.show_time, s.hall
    FROM movie_bookings mb
    JOIN shows s ON mb.show_id = s.id
    JOIN movies m ON s.movie_id = m.id
    WHERE mb.booking_ref = ? AND mb.user_id = ?
  `).get(req.params.ref, req.user.id);

  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
  res.json({ success: true, booking });
});

// POST /api/booking/validate-offer - validate offer code
router.post('/validate-offer', (req, res) => {
  const { code, amount, type } = req.body;
  const offer = db.prepare(
    "SELECT * FROM offers WHERE code = ? AND is_active = 1 AND (applies_to = 'all' OR applies_to = ?)"
  ).get(code, type || 'all');

  if (!offer) return res.status(404).json({ success: false, message: 'Invalid offer code' });
  if (amount < offer.min_amount)
    return res.status(400).json({ success: false, message: `Minimum order ₹${offer.min_amount} required` });

  const discount = Math.min((amount * offer.discount_pct) / 100, offer.max_discount);
  res.json({
    success: true,
    offer,
    discount: Math.round(discount),
    finalAmount: Math.round(amount - discount)
  });
});

module.exports = router;
