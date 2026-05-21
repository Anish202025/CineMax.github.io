
function loadCheckoutData() {
  const params = new URLSearchParams(window.location.search);

  const movie    = params.get('movie')    || 'Thunder Force Rising';
  const genre    = params.get('genre')    || 'Action / Sci-Fi';
  const emoji    = params.get('emoji')    || '🦸';
  const lang     = params.get('lang')     || 'Hindi';
  const seats    = params.get('seats')    || 'F3, F4';
  const count    = params.get('count')    || '2';
  const category = params.get('category') || 'Normal';
  const ticketPrice = parseInt(params.get('ticketPrice')) || 360;
  const convFee     = parseInt(params.get('convFee'))     || 30;
  const total       = parseInt(params.get('total'))       || 390;

  // Movie card update
  document.querySelector('.movie-summary-emoji').textContent = emoji;
  document.querySelector('.movie-summary-info h4').textContent = movie;
  document.querySelector('.movie-summary-info p:nth-child(2)').textContent = genre + ' • ' + lang;

  // Summary rows update
  const rows = document.querySelectorAll('.summary-row');
  rows.forEach(row => {
    const label = row.querySelector('span:first-child').textContent.trim();
    const valueEl = row.querySelector('span:last-child');

    if (label === 'Seats')      valueEl.textContent = seats;
    if (label === 'Category')   valueEl.textContent = category;
    if (label.startsWith('Ticket Price')) {
      row.querySelector('span:first-child').textContent = `Ticket Price (${count}x)`;
      valueEl.textContent = '₹' + ticketPrice;
    }
    if (label === 'Convenience Fee') valueEl.textContent = '₹' + convFee;
  });

  // Total update
  const totalRow = document.querySelector('.summary-row.total span:last-child');
  if (totalRow) totalRow.textContent = '₹' + total;

  // Store for payment processing
  window._checkoutTotal = total;
  window._checkoutMovie = movie;
  window._checkoutSeats = seats;
}

loadCheckoutData();

// ── Payment method switch ──
function selectPayment(el, type) {
  document.querySelectorAll('.payment-option').forEach(opt => opt.classList.remove('active'));
  el.classList.add('active');

  document.getElementById('cardForm').style.display = 'none';
  document.getElementById('upiForm').style.display = 'none';
  document.getElementById('netbankingForm').style.display = 'none';
  document.getElementById('walletForm').style.display = 'none';

  if (type === 'card')        document.getElementById('cardForm').style.display = 'block';
  if (type === 'upi')         document.getElementById('upiForm').style.display = 'block';
  if (type === 'netbanking')  document.getElementById('netbankingForm').style.display = 'block';
  if (type === 'wallet')      document.getElementById('walletForm').style.display = 'block';
}

// ── Card formatting ──
function formatCard(input) {
  let value = input.value.replace(/\D/g, '');
  value = value.match(/.{1,4}/g)?.join(' ') || value;
  input.value = value;
}

function formatExpiry(input) {
  let value = input.value.replace(/\D/g, '');
  if (value.length >= 2) {
    value = value.slice(0, 2) + ' / ' + value.slice(2, 4);
  }
  input.value = value;
}

// ── Promo code ──
function applyPromo() {
  const input = document.querySelector('.offer-apply input').value.trim().toUpperCase();
  const msg = document.getElementById('offerMsg');

  const promoCodes = {
    'CINE50':   '🎉 50% OFF applied! You saved ₹' + Math.round((window._checkoutTotal || 390) * 0.5),
    'FIRST100': '🎉 ₹100 OFF applied on first booking!',
    'SBI30':    '🎉 30% OFF applied with SBI card!',
  };

  if (promoCodes[input]) {
    msg.textContent = promoCodes[input];
    msg.className = 'offer-msg success';
  } else if (input === '') {
    msg.textContent = 'Please enter a promo code';
    msg.className = 'offer-msg error';
  } else {
    msg.textContent = '❌ Invalid promo code. Try: CINE50, FIRST100, SBI30';
    msg.className = 'offer-msg error';
  }
}

// ── Payment processing ──
function processPayment() {
  const name  = document.getElementById('fullName').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();

  if (!name || !email || !phone) {
    alert('⚠️ Please fill in all personal details!');
    return;
  }
  if (!validateEmail(email)) {
    alert('⚠️ Please enter a valid email address!');
    return;
  }

  const btn = document.querySelector('.btn-pay');
  btn.textContent = '⏳ Processing...';
  btn.disabled = true;

  // Confirmation page ko bhi data pass karo
  const params = new URLSearchParams(window.location.search);
  params.set('name', name);
  params.set('email', email);

  setTimeout(() => {
    window.location.href = 'confirmation.html?' + params.toString();
  }, 2000);
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}



