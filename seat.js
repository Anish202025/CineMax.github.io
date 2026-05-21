const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET /api/seats/:showId - get seat layout for a show
router.get('/:showId', (req, res) => {
  const showId = req.params.showId;
  const show = db.prepare('SELECT * FROM shows WHERE id = ?').get(showId);
  if (!show) return res.status(404).json({ success: false, message: 'Show not found' });

  // Auto-generate seats if none exist
  let seats = db.prepare('SELECT * FROM seats WHERE show_id = ? ORDER BY row_label, seat_number').all(showId);
  if (seats.length === 0) {
    seats = generateSeats(showId);
  }

  // Group by row
  const layout = {};
  seats.forEach(seat => {
    if (!layout[seat.row_label]) layout[seat.row_label] = [];
    layout[seat.row_label].push(seat);
  });

  res.json({ success: true, show, layout, seats });
});

function generateSeats(showId) {
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const seatsPerRow = 12;
  const insertSeat = db.prepare(
    'INSERT INTO seats (show_id, seat_number, row_label, category) VALUES (?, ?, ?, ?)'
  );
  const insertMany = db.transaction(() => {
    rows.forEach(row => {
      for (let i = 1; i <= seatsPerRow; i++) {
        const cat = row <= 'B' ? 'premium' : row <= 'D' ? 'normal' : 'economy';
        insertSeat.run(showId, `${row}${i}`, row, cat);
      }
    });
  });
  insertMany();
  return db.prepare('SELECT * FROM seats WHERE show_id = ? ORDER BY row_label, seat_number').all(showId);
}

// POST /api/seats/hold - temporarily hold seats
router.post('/hold', (req, res) => {
  const { showId, seatIds } = req.body;
  if (!seatIds || seatIds.length === 0)
    return res.status(400).json({ success: false, message: 'No seats selected' });

  // Check availability
  const placeholders = seatIds.map(() => '?').join(',');
  const booked = db.prepare(
    `SELECT * FROM seats WHERE id IN (${placeholders}) AND status != 'available'`
  ).all(...seatIds);

  if (booked.length > 0)
    return res.status(400).json({ success: false, message: 'Some seats are already booked', seats: booked });

  // Mark as held
  db.prepare(`UPDATE seats SET status = 'held' WHERE id IN (${placeholders})`).run(...seatIds);
  res.json({ success: true, message: 'Seats held for 10 minutes' });
});

module.exports = router;
