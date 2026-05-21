const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { authMiddleware } = require('./auth');

function generateRef(prefix) {
  return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();
}

// GET /api/food/categories - all categories
router.get('/categories', (req, res) => {
  const cats = db.prepare('SELECT * FROM food_categories').all();
  res.json({ success: true, categories: cats });
});

// GET /api/food/menu - all food items (with category filter)
router.get('/menu', (req, res) => {
  const { category_id, is_veg, search } = req.query;
  let query = `
    SELECT fi.*, fc.name as category_name, fc.icon as category_icon
    FROM food_items fi
    JOIN food_categories fc ON fi.category_id = fc.id
    WHERE fi.is_available = 1
  `;
  const params = [];
  if (category_id) { query += ' AND fi.category_id = ?';  params.push(category_id); }
  if (is_veg !== undefined) { query += ' AND fi.is_veg = ?'; params.push(Number(is_veg)); }
  if (search) { query += ' AND fi.name LIKE ?'; params.push(`%${search}%`); }
  query += ' ORDER BY fi.rating DESC';

  const items = db.prepare(query).all(...params);
  res.json({ success: true, items });
});

// GET /api/food/menu/:id - single item
router.get('/menu/:id', (req, res) => {
  const item = db.prepare(`
    SELECT fi.*, fc.name as category_name
    FROM food_items fi JOIN food_categories fc ON fi.category_id = fc.id
    WHERE fi.id = ?
  `).get(req.params.id);
  if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
  res.json({ success: true, item });
});

// POST /api/food/order - place food order
router.post('/order', authMiddleware, (req, res) => {
  const { items, delivery_type, address, offerCode } = req.body;
  // items = [{ id, quantity, name, price }, ...]
  if (!items || items.length === 0)
    return res.status(400).json({ success: false, message: 'Cart is empty' });

  // Validate items from DB
  let total = 0;
  const validatedItems = items.map(item => {
    const dbItem = db.prepare('SELECT * FROM food_items WHERE id = ? AND is_available = 1').get(item.id);
    if (!dbItem) throw new Error(`Item ${item.id} not available`);
    total += dbItem.price * item.quantity;
    return { id: dbItem.id, name: dbItem.name, price: dbItem.price, quantity: item.quantity };
  });

  // Apply offer
  let discount = 0;
  if (offerCode) {
    const offer = db.prepare(
      "SELECT * FROM offers WHERE code = ? AND is_active = 1 AND (applies_to = 'all' OR applies_to = 'food')"
    ).get(offerCode);
    if (offer && total >= offer.min_amount) {
      discount = Math.min((total * offer.discount_pct) / 100, offer.max_discount);
      total -= discount;
    }
  }

  const orderRef = generateRef('FOOD');
  db.prepare(`
    INSERT INTO food_orders (order_ref, user_id, items, total_amount, delivery_type, address, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(orderRef, req.user.id, JSON.stringify(validatedItems), total, delivery_type || 'delivery', address || null, 'confirmed');

  res.json({
    success: true,
    message: 'Order placed successfully!',
    order: { ref: orderRef, items: validatedItems, total, discount, delivery_type, estimatedTime: '30-40 mins' }
  });
});

// GET /api/food/orders - user's food orders
router.get('/orders', authMiddleware, (req, res) => {
  const orders = db.prepare(
    'SELECT * FROM food_orders WHERE user_id = ? ORDER BY ordered_at DESC'
  ).all(req.user.id);
  res.json({ success: true, orders });
});

// GET /api/food/orders/:ref - single order
router.get('/orders/:ref', authMiddleware, (req, res) => {
  const order = db.prepare(
    'SELECT * FROM food_orders WHERE order_ref = ? AND user_id = ?'
  ).get(req.params.ref, req.user.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  order.items = JSON.parse(order.items);
  res.json({ success: true, order });
});

module.exports = router;
