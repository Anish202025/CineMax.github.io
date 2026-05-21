const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET /api/offers - all active offers
router.get('/', (req, res) => {
  const { type } = req.query;
  let query = "SELECT * FROM offers WHERE is_active = 1";
  const params = [];
  if (type) { query += " AND (applies_to = ? OR applies_to = 'all')"; params.push(type); }
  const offers = db.prepare(query).all(...params);
  res.json({ success: true, offers });
});

// POST /api/offers/validate - validate an offer code
router.post('/validate', (req, res) => {
  const { code, amount, type } = req.body;
  const offer = db.prepare(
    "SELECT * FROM offers WHERE code = ? AND is_active = 1 AND (applies_to = 'all' OR applies_to = ?)"
  ).get(code, type || 'all');

  if (!offer) return res.status(404).json({ success: false, message: 'Invalid or expired offer code' });
  if (amount && amount < offer.min_amount)
    return res.status(400).json({ success: false, message: `Minimum amount ₹${offer.min_amount} required` });

  const discount = amount ? Math.min((amount * offer.discount_pct) / 100, offer.max_discount) : null;
  res.json({ success: true, offer, discount: discount ? Math.round(discount) : null });
});

module.exports = router;
