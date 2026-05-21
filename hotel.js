const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { authMiddleware } = require('./auth');

function generateRef(prefix) {
  return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();
}

// GET /api/hotel - all hotels
router.get('/', (req, res) => {
  const { location, stars, search } = req.query;
  let query = 'SELECT * FROM hotels WHERE 1=1';
  const params = [];
  if (location) { query += ' AND location LIKE ?'; params.push(`%${location}%`); }
  if (stars)    { query += ' AND star_rating = ?'; params.push(Number(stars)); }
  if (search)   { query += ' AND name LIKE ?';     params.push(`%${search}%`); }
  query += ' ORDER BY star_rating DESC';

  const hotels = db.prepare(query).all(...params);
  res.json({ success: true, hotels });
});

// GET /api/hotel/:id - hotel details with rooms
router.get('/:id', (req, res) => {
  const hotel = db.prepare('SELECT * FROM hotels WHERE id = ?').get(req.params.id);
  if (!hotel) return res.status(404).json({ success: false, message: 'Hotel not found' });

  const rooms = db.prepare('SELECT * FROM hotel_rooms WHERE hotel_id = ? ORDER BY price_per_night').all(req.params.id);
  hotel.amenities = hotel.amenities ? hotel.amenities.split(',') : [];
  rooms.forEach(r => { r.amenities = r.amenities ? r.amenities.split(',') : []; });

  res.json({ success: true, hotel, rooms });
});

// GET /api/hotel/:id/rooms - available rooms (with date filter)
router.get('/:id/rooms', (req, res) => {
  const { check_in, check_out } = req.query;
  const rooms = db.prepare('SELECT * FROM hotel_rooms WHERE hotel_id = ?').all(req.params.id);

  if (check_in && check_out) {
    // Check which rooms are already booked for those dates
    const bookedRoomIds = db.prepare(`
      SELECT DISTINCT room_id FROM hotel_bookings
      WHERE payment_status = 'confirmed'
      AND NOT (check_out_date <= ? OR check_in_date >= ?)
    `).all(check_in, check_out).map(r => r.room_id);

    rooms.forEach(r => {
      r.available = !bookedRoomIds.includes(r.id);
      r.amenities = r.amenities ? r.amenities.split(',') : [];
    });
  } else {
    rooms.forEach(r => { r.available = true; r.amenities = r.amenities ? r.amenities.split(',') : []; });
  }

  res.json({ success: true, rooms });
});

// POST /api/hotel/book - book a hotel room
router.post('/book', authMiddleware, (req, res) => {
  const { roomId, checkIn, checkOut, guests, specialReq, offerCode } = req.body;
  if (!roomId || !checkIn || !checkOut)
    return res.status(400).json({ success: false, message: 'Room, check-in, check-out required' });

  const room = db.prepare('SELECT * FROM hotel_rooms WHERE id = ?').get(roomId);
  if (!room) return res.status(404).json({ success: false, message: 'Room not found' });

  // Check availability
  const conflict = db.prepare(`
    SELECT id FROM hotel_bookings
    WHERE room_id = ? AND payment_status = 'confirmed'
    AND NOT (check_out_date <= ? OR check_in_date >= ?)
  `).get(roomId, checkIn, checkOut);
  if (conflict) return res.status(400).json({ success: false, message: 'Room not available for selected dates' });

  // Calculate nights & total
  const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
  if (nights <= 0) return res.status(400).json({ success: false, message: 'Invalid dates' });

  let total = room.price_per_night * nights;

  // Apply offer
  let discount = 0;
  if (offerCode) {
    const offer = db.prepare(
      "SELECT * FROM offers WHERE code = ? AND is_active = 1 AND (applies_to = 'all' OR applies_to = 'hotel')"
    ).get(offerCode);
    if (offer && total >= offer.min_amount) {
      discount = Math.min((total * offer.discount_pct) / 100, offer.max_discount);
      total -= discount;
    }
  }

  const bookingRef = generateRef('HTL');
  db.prepare(`
    INSERT INTO hotel_bookings
    (booking_ref, user_id, room_id, check_in_date, check_out_date, guests, total_amount, special_req, payment_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(bookingRef, req.user.id, roomId, checkIn, checkOut, guests || 1, total, specialReq || null, 'confirmed');

  res.json({
    success: true,
    message: 'Hotel booked successfully!',
    booking: {
      ref: bookingRef,
      hotel: db.prepare('SELECT name, location FROM hotels WHERE id = ?').get(room.hotel_id),
      room: room.room_type,
      checkIn, checkOut, nights,
      total, discount
    }
  });
});

// GET /api/hotel/booking/:ref - booking details
router.get('/booking/:ref', authMiddleware, (req, res) => {
  const booking = db.prepare(`
    SELECT hb.*, hr.room_type, hr.price_per_night, hr.amenities as room_amenities,
           h.name as hotel_name, h.location, h.star_rating
    FROM hotel_bookings hb
    JOIN hotel_rooms hr ON hb.room_id = hr.id
    JOIN hotels h ON hr.hotel_id = h.id
    WHERE hb.booking_ref = ? AND hb.user_id = ?
  `).get(req.params.ref, req.user.id);

  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
  res.json({ success: true, booking });
});

module.exports = router;
