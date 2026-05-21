// ─── CONFIG ───────────────────────────────────────────────────────────────────
const API = 'http://localhost:3000/api';

// ─── STATE ────────────────────────────────────────────────────────────────────
let allItems = [];
let categories = [];
let cart = JSON.parse(localStorage.getItem('foodCart') || '[]');
let appliedOffer = null;
let selectedCategory = 'all';

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await loadCategories();
  await loadMenu();
  renderCart();
  checkAuth();
});

function checkAuth() {
  const token = localStorage.getItem('token');
  const loginBtn = document.getElementById('loginBtn');
  if (token) {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    loginBtn.textContent = user.name || 'Profile';
    loginBtn.href = 'admin.html';
  }
}

// ─── CATEGORIES ───────────────────────────────────────────────────────────────
async function loadCategories() {
  try {
    const res = await fetch(`${API}/food/categories`);
    const data = await res.json();
    categories = data.categories || [];
    const row = document.getElementById('categoriesRow');
    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'cat-chip';
      btn.dataset.id = cat.id;
      btn.textContent = `${cat.icon} ${cat.name}`;
      btn.onclick = () => selectCategory(btn, cat.id);
      row.appendChild(btn);
    });
  } catch {
    useMockCategories();
  }
}

function useMockCategories() {
  const mockCats = [
    { id: 1, name: 'Burgers', icon: '🍔' },
    { id: 2, name: 'Pizza', icon: '🍕' },
    { id: 3, name: 'Biryani', icon: '🍛' },
    { id: 4, name: 'Beverages', icon: '🥤' },
    { id: 5, name: 'Snacks', icon: '🍿' },
    { id: 6, name: 'Desserts', icon: '🍰' },
  ];
  const row = document.getElementById('categoriesRow');
  mockCats.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'cat-chip';
    btn.dataset.id = cat.id;
    btn.textContent = `${cat.icon} ${cat.name}`;
    btn.onclick = () => selectCategory(btn, cat.id);
    row.appendChild(btn);
  });
}

function selectCategory(btn, id) {
  document.querySelectorAll('.cat-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selectedCategory = id;
  filterItems();
  const catName = id === 'all' ? 'All Items' : btn.textContent.trim();
  document.getElementById('sectionTitle').textContent = catName;
}

// ─── MENU ─────────────────────────────────────────────────────────────────────
async function loadMenu() {
  try {
    const res = await fetch(`${API}/food/menu`);
    const data = await res.json();
    allItems = data.items || [];
  } catch {
    allItems = getMockItems();
  }
  filterItems();
}

function filterItems() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const vegOnly = document.getElementById('vegOnly').checked;
  const sort = document.getElementById('sortSelect').value;

  let filtered = [...allItems];
  if (selectedCategory !== 'all') filtered = filtered.filter(i => i.category_id == selectedCategory);
  if (vegOnly) filtered = filtered.filter(i => i.is_veg === 1 || i.is_veg === true);
  if (search) filtered = filtered.filter(i => i.name.toLowerCase().includes(search) || (i.description || '').toLowerCase().includes(search));

  if (sort === 'price_asc') filtered.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') filtered.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));

  renderMenu(filtered);
}

function renderMenu(items) {
  const grid = document.getElementById('menuGrid');
  const empty = document.getElementById('emptyState');
  document.getElementById('itemCount').textContent = `${items.length} items`;

  if (items.length === 0) { grid.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  const foodEmojis = { 1: '🍔', 2: '🍕', 3: '🍛', 4: '🥤', 5: '🍿', 6: '🍰' };
  grid.innerHTML = items.map(item => {
    const emoji = foodEmojis[item.category_id] || '🍽️';
    const cartItem = cart.find(c => c.id === item.id);
    const qty = cartItem ? cartItem.quantity : 0;
    const isVeg = item.is_veg === 1 || item.is_veg === true;

    return `
      <div class="food-card">
        <div class="card-img">
          ${emoji}
          <span class="veg-badge ${isVeg ? 'veg' : 'nonveg'}"></span>
          <span class="rating-badge">⭐ ${(item.rating || 4.0).toFixed(1)}</span>
        </div>
        <div class="card-body">
          <p class="card-cat">${item.category_name || ''}</p>
          <h3 class="card-name">${item.name}</h3>
          <p class="card-desc">${item.description || ''}</p>
          <div class="card-footer">
            <span class="card-price">₹${item.price}</span>
            ${qty === 0
              ? `<button class="add-btn" onclick="addToCart(${item.id})">+ Add</button>`
              : `<div class="qty-control">
                  <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
                  <span class="qty-num">${qty}</span>
                  <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
                </div>`
            }
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ─── CART ─────────────────────────────────────────────────────────────────────
function addToCart(itemId) {
  const item = allItems.find(i => i.id === itemId);
  if (!item) return;
  const existing = cart.find(c => c.id === itemId);
  if (existing) { existing.quantity++; }
  else { cart.push({ id: item.id, name: item.name, price: item.price, quantity: 1 }); }
  saveCart();
  filterItems();
  renderCart();
}

function changeQty(itemId, delta) {
  const idx = cart.findIndex(c => c.id === itemId);
  if (idx === -1) return;
  cart[idx].quantity += delta;
  if (cart[idx].quantity <= 0) cart.splice(idx, 1);
  saveCart();
  filterItems();
  renderCart();
}

function saveCart() {
  localStorage.setItem('foodCart', JSON.stringify(cart));
  document.getElementById('cartCount').textContent = cart.reduce((s, i) => s + i.quantity, 0);
}

function renderCart() {
  const count = cart.reduce((s, i) => s + i.quantity, 0);
  document.getElementById('cartCount').textContent = count;

  const itemsEl = document.getElementById('cartItems');
  if (cart.length === 0) {
    itemsEl.innerHTML = `<div class="empty-cart"><span>🛒</span><p>Your cart is empty</p></div>`;
    document.getElementById('cartSummary').innerHTML = '';
    return;
  }

  itemsEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <span class="cart-item-name">${item.name}</span>
      <div class="qty-control">
        <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
        <span class="qty-num">${item.quantity}</span>
        <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
      </div>
      <span class="cart-item-price">₹${item.price * item.quantity}</span>
    </div>
  `).join('');

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = appliedOffer ? appliedOffer.discount : 0;
  const delivery = subtotal > 0 ? 40 : 0;
  const total = subtotal - discount + delivery;

  document.getElementById('cartSummary').innerHTML = `
    <div class="summary-row"><span>Subtotal</span><span>₹${subtotal}</span></div>
    <div class="summary-row"><span>Delivery</span><span>₹${delivery}</span></div>
    ${discount > 0 ? `<div class="summary-row discount"><span>Discount</span><span>−₹${discount}</span></div>` : ''}
    <div class="summary-row total"><span>Total</span><span>₹${total}</span></div>
  `;
}

function toggleCart() {
  const panel = document.getElementById('cartPanel');
  const overlay = document.getElementById('cartOverlay');
  panel.classList.toggle('open');
  overlay.classList.toggle('visible');
}

// ─── OFFERS ───────────────────────────────────────────────────────────────────
async function applyOffer() {
  const code = document.getElementById('offerInput').value.trim().toUpperCase();
  if (!code) return;
  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  try {
    const res = await fetch(`${API}/offers/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, amount: subtotal, type: 'food' })
    });
    const data = await res.json();
    if (data.success) {
      appliedOffer = data;
      renderCart();
      alert(`🎉 Offer applied! You save ₹${data.discount}`);
    } else {
      alert(data.message);
    }
  } catch {
    alert('Could not validate offer. Try again.');
  }
}

// ─── ORDER ────────────────────────────────────────────────────────────────────
async function placeOrder() {
  if (cart.length === 0) return alert('Add items to cart first!');
  const token = localStorage.getItem('token');
  if (!token) { alert('Please login to place order!'); window.location.href = 'login.html'; return; }

  try {
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const res = await fetch(`${API}/food/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        items: cart,
        delivery_type: 'delivery',
        offerCode: appliedOffer?.offer?.code || null
      })
    });
    const data = await res.json();
    if (data.success) {
      cart = []; saveCart(); filterItems();
      appliedOffer = null;
      toggleCart();
      document.getElementById('successMsg').textContent = `Order #${data.order.ref} placed successfully!`;
      document.getElementById('successModal').style.display = 'grid';
    } else {
      alert(data.message);
    }
  } catch {
    // Demo mode
    const ref = 'FOOD' + Math.random().toString(36).substring(2, 8).toUpperCase();
    cart = []; saveCart(); filterItems();
    toggleCart();
    document.getElementById('successMsg').textContent = `Order #${ref} placed! (Demo Mode)`;
    document.getElementById('successModal').style.display = 'grid';
  }
}

function closeModal() {
  document.getElementById('successModal').style.display = 'none';
}

// ─── MOCK DATA (offline fallback) ─────────────────────────────────────────────
function getMockItems() {
  return [
    { id: 1, category_id: 1, name: 'Classic Burger', description: 'Juicy beef patty with fresh veggies', price: 149, is_veg: 0, rating: 4.5, category_name: 'Burgers' },
    { id: 2, category_id: 1, name: 'Veg Burger', description: 'Crispy aloo tikki with mint chutney', price: 99, is_veg: 1, rating: 4.3, category_name: 'Burgers' },
    { id: 3, category_id: 1, name: 'Double Decker', description: 'Two patties, extra cheese & sauce', price: 199, is_veg: 0, rating: 4.7, category_name: 'Burgers' },
    { id: 4, category_id: 2, name: 'Margherita Pizza', description: 'Classic tomato & mozzarella', price: 249, is_veg: 1, rating: 4.4, category_name: 'Pizza' },
    { id: 5, category_id: 2, name: 'Chicken BBQ Pizza', description: 'Smoked chicken with BBQ sauce', price: 329, is_veg: 0, rating: 4.6, category_name: 'Pizza' },
    { id: 6, category_id: 2, name: 'Paneer Tikka Pizza', description: 'Indian spiced paneer on pizza', price: 299, is_veg: 1, rating: 4.5, category_name: 'Pizza' },
    { id: 7, category_id: 3, name: 'Chicken Biryani', description: 'Hyderabadi dum biryani', price: 249, is_veg: 0, rating: 4.8, category_name: 'Biryani' },
    { id: 8, category_id: 3, name: 'Veg Biryani', description: 'Aromatic basmati with mixed veggies', price: 199, is_veg: 1, rating: 4.3, category_name: 'Biryani' },
    { id: 9, category_id: 4, name: 'Cold Coffee', description: 'Rich creamy cold coffee', price: 99, is_veg: 1, rating: 4.5, category_name: 'Beverages' },
    { id: 10, category_id: 4, name: 'Mango Shake', description: 'Fresh Alphonso mango shake', price: 129, is_veg: 1, rating: 4.7, category_name: 'Beverages' },
    { id: 11, category_id: 5, name: 'Popcorn (Large)', description: 'Buttery caramel popcorn', price: 149, is_veg: 1, rating: 4.6, category_name: 'Snacks' },
    { id: 12, category_id: 5, name: 'Nachos & Dip', description: 'Crispy nachos with salsa', price: 129, is_veg: 1, rating: 4.4, category_name: 'Snacks' },
    { id: 13, category_id: 6, name: 'Chocolate Brownie', description: 'Warm fudgy brownie with ice cream', price: 159, is_veg: 1, rating: 4.8, category_name: 'Desserts' },
    { id: 14, category_id: 6, name: 'Gulab Jamun', description: 'Soft khoya balls in sugar syrup', price: 89, is_veg: 1, rating: 4.5, category_name: 'Desserts' },
  ];
}
