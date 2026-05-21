// ─── CONFIG ───────────────────────────────────────────────────────────────────
const API = 'http://localhost:3000/api';

// ─── STATE ────────────────────────────────────────────────────────────────────
let allHotels = [];
let selectedStars = 'all';
let currentBooking = null;
let appliedOffer = null;

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  setMinDates();
  await loadHotels();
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

function setMinDates() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('checkIn').min = today;
  document.getElementById('checkIn').value = today;
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  document.getElementById('checkOut').min = tomorrow;
  document.getElementById('checkOut').value = tomorrow;
}

function updateCheckout() {
  const ci = new Date(document.getElementById('checkIn').value);
  const tomorrow = new Date(ci.getTime() + 86400000).toISOString().split('T')[0];
  document.getElementById('checkOut').min = tomorrow;
  if (document.getElementById('checkOut').value <= document.getElementById('checkIn').value) {
    document.getElementById('checkOut').value = tomorrow;
  }
}

// ─── LOAD HOTELS ──────────────────────────────────────────────────────────────
async function loadHotels() {
  try {
    const res = await fetch(`${API}/hotel`);
    const data = await res.json();
    allHotels = data.hotels || [];
  } catch {
    allHotels = getMockHotels();
  }
  renderHotels(allHotels);
}

function filterByStar(btn, stars) {
  document.querySelectorAll('.star-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selectedStars = stars;
  filterHotels();
}

function filterHotels() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  let filtered = [...allHotels];
  if (selectedStars !== 'all') filtered = filtered.filter(h => h.star_rating === Number(selectedStars));
  if (search) filtered = filtered.filter(h =>
    h.name.toLowerCase().includes(search) || h.location.toLowerCase().includes(search)
  );
  renderHotels(filtered);
}

// ─── RENDER ───────────────────────────────────────────────────────────────────
function renderHotels(hotels) {
  const grid = document.getElementById('hotelsGrid');
  const empty = document.getElementById('emptyState');

  if (hotels.length === 0) { grid.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  const hotelEmojis = { 5: '🏰', 4: '🏨', 3: '🏩', 2: '🏠', 1: '🏡' };
  const stars = (n) => '⭐'.repeat(n);

  grid.innerHTML = hotels.map(hotel => {
    const amenities = (hotel.amenities || '').split(',').slice(0, 4);
    const minPrice = hotel.min_price || getMinPrice(hotel.id);
    return `
      <div class="hotel-card" onclick="openHotelModal(${hotel.id})">
        <div class="hotel-img">
          <span class="hotel-emoji">${hotelEmojis[hotel.star_rating] || '🏨'}</span>
          <div class="star-overlay">${stars(hotel.star_rating)} ${hotel.star_rating}-Star</div>
          ${minPrice ? `<div class="price-overlay">From ₹${minPrice}/night</div>` : ''}
        </div>
        <div class="hotel-body">
          <h3 class="hotel-name">${hotel.name}</h3>
          <p class="hotel-location"><i class="fa fa-location-dot"></i>${hotel.location}</p>
          <p class="hotel-desc">${hotel.description || ''}</p>
          <div class="amenities-row">
            ${amenities.map(a => `<span class="amenity-tag">${a.trim()}</span>`).join('')}
          </div>
          <button class="view-btn">View Rooms & Book</button>
        </div>
      </div>
    `;
  }).join('');
}

function getMinPrice(hotelId) {
  const prices = { 1: 4999, 2: 2499, 3: 3999, 4: 2799, 5: 999 };
  return prices[hotelId] || 1999;
}

// ─── HOTEL MODAL ──────────────────────────────────────────────────────────────
async function openHotelModal(hotelId) {
  document.getElementById('hotelModal').style.display = 'grid';
  const content = document.getElementById('hotelModalContent');
  content.innerHTML = '<div style="text-align:center;padding:40px;color:#7a8fa8">Loading rooms...</div>';

  try {
    const res = await fetch(`${API}/hotel/${hotelId}`);
    const data = await res.json();
    renderHotelDetail(data.hotel, data.rooms);
  } catch {
    const hotel = allHotels.find(h => h.id === hotelId) || getMockHotels().find(h => h.id === hotelId);
    renderHotelDetail(hotel, getMockRooms(hotelId));
  }
}

function renderHotelDetail(hotel, rooms) {
  const content = document.getElementById('hotelModalContent');
  const amenities = Array.isArray(hotel.amenities) ? hotel.amenities : (hotel.amenities || '').split(',');

  content.innerHTML = `
    <div class="hotel-detail-header">
      <h2>${hotel.name}</h2>
      <p><i class="fa fa-location-dot" style="color:var(--gold)"></i> ${hotel.location}</p>
      <p style="color:var(--muted);margin-top:8px">${hotel.description || ''}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">
        ${amenities.map(a => `<span class="amenity-tag">${a.trim()}</span>`).join('')}
      </div>
    </div>
    <h3 style="margin-bottom:16px;font-size:1.1rem;color:var(--muted)">Available Rooms</h3>
    <div class="rooms-grid">
      ${rooms.map(room => {
        const amenityList = Array.isArray(room.amenities) ? room.amenities : (room.amenities || '').split(',');
        return `
          <div class="room-card">
            <div class="room-info">
              <h4>${room.room_type}</h4>
              <p>${room.description || ''}</p>
              <div class="room-amenities">
                ${amenityList.slice(0,4).map(a => `<span class="room-amenity">${a.trim()}</span>`).join('')}
              </div>
              <p style="margin-top:8px;font-size:0.8rem;color:var(--muted)">
                👥 Max ${room.max_guests} guests
              </p>
            </div>
            <div class="room-price">
              <strong>₹${room.price_per_night}</strong>
              <small>per night</small>
              <br/>
              <button class="book-room-btn" onclick="openBookingModal(${JSON.stringify(room).replace(/"/g,"'")}, ${JSON.stringify(hotel).replace(/"/g,"'")})">
                Book Now
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function closeHotelModal() {
  document.getElementById('hotelModal').style.display = 'none';
}

// ─── BOOKING MODAL ────────────────────────────────────────────────────────────
function openBookingModal(room, hotel) {
  currentBooking = { room, hotel };
  appliedOffer = null;
  closeHotelModal();

  const checkIn = document.getElementById('checkIn').value;
  const checkOut = document.getElementById('checkOut').value;
  const guests = document.getElementById('guestCount').value;
  const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / 86400000) || 1;

  document.getElementById('bookingDetails').innerHTML = `
    <div class="booking-info">
      <p><strong>${hotel.name}</strong></p>
      <p>${hotel.location}</p>
      <p>Room: <strong>${room.room_type}</strong></p>
      <p>Check-in: <strong>${checkIn}</strong> | Check-out: <strong>${checkOut}</strong></p>
      <p>Nights: <strong>${nights}</strong> | Guests: <strong>${guests}</strong></p>
    </div>
  `;
  currentBooking.checkIn = checkIn;
  currentBooking.checkOut = checkOut;
  currentBooking.guests = guests;
  currentBooking.nights = nights;

  renderBookingSummary();
  document.getElementById('bookingModal').style.display = 'grid';
}

function renderBookingSummary() {
  const { room, nights } = currentBooking;
  const subtotal = room.price_per_night * nights;
  const taxes = Math.round(subtotal * 0.12);
  const discount = appliedOffer ? appliedOffer.discount : 0;
  const total = subtotal + taxes - discount;

  currentBooking.total = total;

  document.getElementById('bookingSummary').innerHTML = `
    <div class="booking-summary">
      <div class="sum-row"><span>₹${room.price_per_night} × ${nights} night(s)</span><span>₹${subtotal}</span></div>
      <div class="sum-row"><span>Taxes & fees (12%)</span><span>₹${taxes}</span></div>
      ${discount > 0 ? `<div class="sum-row discount"><span>Offer Discount</span><span>−₹${discount}</span></div>` : ''}
      <div class="sum-row total"><span>Total</span><span>₹${total}</span></div>
    </div>
  `;
}

function closeBookingModal() {
  document.getElementById('bookingModal').style.display = 'none';
}

// ─── OFFER ────────────────────────────────────────────────────────────────────
async function applyHotelOffer() {
  const code = document.getElementById('hotelOfferInput').value.trim().toUpperCase();
  if (!code) return;

  try {
    const res = await fetch(`${API}/offers/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, amount: currentBooking.total, type: 'hotel' })
    });
    const data = await res.json();
    if (data.success) {
      appliedOffer = data;
      renderBookingSummary();
      alert(`✅ Offer applied! Save ₹${data.discount}`);
    } else { alert(data.message); }
  } catch {
    // Demo: apply 10% discount
    const disc = Math.round(currentBooking.total * 0.1);
    appliedOffer = { discount: disc };
    renderBookingSummary();
    alert(`✅ Offer applied! Save ₹${disc} (Demo)`);
  }
}

// ─── CONFIRM BOOKING ──────────────────────────────────────────────────────────
async function confirmBooking() {
  const token = localStorage.getItem('token');
  if (!token) { alert('Please login to book!'); window.location.href = 'login.html'; return; }

  const { room, hotel, checkIn, checkOut, guests, total } = currentBooking;
  const specialReq = document.getElementById('specialReq').value;

  try {
    const res = await fetch(`${API}/hotel/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        roomId: room.id,
        checkIn, checkOut, guests,
        specialReq,
        offerCode: appliedOffer?.offer?.code || null
      })
    });
    const data = await res.json();
    showSuccess(data.booking || { ref: 'DEMO' + Math.random().toString(36).substring(2,8).toUpperCase() });
  } catch {
    const ref = 'HTL' + Math.random().toString(36).substring(2, 8).toUpperCase();
    showSuccess({ ref, checkIn, checkOut, total, room: room.room_type, hotel_name: hotel.name });
  }
}

function showSuccess(booking) {
  closeBookingModal();
  const { room, hotel, checkIn, checkOut, nights } = currentBooking;
  document.getElementById('successText').textContent = `Booking #${booking.ref} confirmed!`;
  document.getElementById('successDetails').innerHTML = `
    <p>🏨 Hotel: <span>${hotel.name}</span></p>
    <p>🛏️ Room: <span>${room.room_type}</span></p>
    <p>📅 Check-in: <span>${checkIn}</span></p>
    <p>📅 Check-out: <span>${checkOut}</span></p>
    <p>🌙 Nights: <span>${nights}</span></p>
    <p>💰 Total Paid: <span>₹${currentBooking.total}</span></p>
  `;
  document.getElementById('successModal').style.display = 'grid';
}

function closeSuccessModal() {
  document.getElementById('successModal').style.display = 'none';
}

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
function getMockHotels() {
  return [
    { id: 1, name: 'The Grand Ludhiana', location: 'Ferozepur Road, Ludhiana', description: 'Luxury 5-star hotel in the heart of Ludhiana', star_rating: 5, amenities: 'Pool,Spa,Gym,Restaurant,WiFi,Parking' },
    { id: 2, name: 'Hotel City Inn', location: 'Mall Road, Ludhiana', description: 'Premium business hotel with modern amenities', star_rating: 4, amenities: 'Restaurant,WiFi,AC,Parking,Gym' },
    { id: 3, name: 'Comfort Suites', location: 'GT Road, Ludhiana', description: 'Comfortable suites for extended stays', star_rating: 3, amenities: 'WiFi,AC,Breakfast,Parking' },
    { id: 4, name: 'Hotel Taj Residency', location: 'Sarabha Nagar, Ludhiana', description: 'Boutique hotel with rooftop dining', star_rating: 4, amenities: 'Rooftop Restaurant,WiFi,Spa,AC,Bar' },
    { id: 5, name: 'Budget Stay Inn', location: 'Bus Stand Road, Ludhiana', description: 'Clean and affordable accommodation', star_rating: 2, amenities: 'WiFi,AC,TV' },
  ];
}

function getMockRooms(hotelId) {
  const roomsByHotel = {
    1: [
      { id: 1, hotel_id: 1, room_type: 'Deluxe Room', description: 'Spacious room with city view', price_per_night: 4999, max_guests: 2, amenities: 'King Bed,Smart TV,Mini Bar,Jacuzzi' },
      { id: 2, hotel_id: 1, room_type: 'Suite', description: 'Luxury suite with separate living area', price_per_night: 9999, max_guests: 4, amenities: 'King Bed,Living Room,Jacuzzi,Butler' },
      { id: 3, hotel_id: 1, room_type: 'Presidential Suite', description: 'Top floor presidential suite', price_per_night: 19999, max_guests: 6, amenities: 'Full Floor,Private Pool,Kitchen,Butler' },
    ],
    2: [
      { id: 4, hotel_id: 2, room_type: 'Standard Room', description: 'Comfortable standard room', price_per_night: 2499, max_guests: 2, amenities: 'Queen Bed,TV,WiFi,AC' },
      { id: 5, hotel_id: 2, room_type: 'Deluxe Room', description: 'Upgraded room with breakfast included', price_per_night: 3499, max_guests: 2, amenities: 'King Bed,TV,WiFi,AC,Breakfast' },
    ],
    3: [
      { id: 6, hotel_id: 3, room_type: 'Suite', description: 'Full suite with kitchen facilities', price_per_night: 3999, max_guests: 4, amenities: 'Kitchen,Living Room,2 Beds,WiFi' },
    ],
    4: [
      { id: 7, hotel_id: 4, room_type: 'Rooftop Room', description: 'Room with rooftop terrace access', price_per_night: 3299, max_guests: 2, amenities: 'Queen Bed,Rooftop Access,WiFi,AC' },
      { id: 8, hotel_id: 4, room_type: 'Deluxe Room', description: 'Elegant room with garden view', price_per_night: 2799, max_guests: 2, amenities: 'King Bed,Garden View,WiFi,AC' },
    ],
    5: [
      { id: 9, hotel_id: 5, room_type: 'Standard Room', description: 'Clean basic room', price_per_night: 999, max_guests: 2, amenities: 'Double Bed,AC,WiFi' },
      { id: 10, hotel_id: 5, room_type: 'Deluxe Room', description: 'Better room with extras', price_per_night: 1499, max_guests: 2, amenities: 'Queen Bed,AC,WiFi,TV' },
    ],
  };
  return roomsByHotel[hotelId] || [];
}
