function generateBookingId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = 'CM';
  for (let i = 0; i < 8; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

function generateBarcode() {
  const container = document.getElementById('barcodeLines');
  const heights = [40, 55, 30, 60, 45, 35, 60, 50, 40, 55, 30, 45, 60, 35, 50,
                   40, 55, 60, 30, 45, 55, 40, 60, 35, 50, 45, 30, 60, 55, 40,
                   35, 60, 50, 40, 55, 30, 60, 45, 35, 55, 40, 60, 30, 50, 45];
  heights.forEach(h => {
    const bar = document.createElement('div');
    bar.style.height = h + 'px';
    container.appendChild(bar);
  });
}

// ✅ FIX: URL se dynamic data load karo
function loadConfirmationData() {
  const params = new URLSearchParams(window.location.search);

  const movie    = params.get('movie')    || 'Thunder Force Rising';
  const genre    = params.get('genre')    || 'Action / Sci-Fi';
  const emoji    = params.get('emoji')    || '🦸';
  const lang     = params.get('lang')     || 'Hindi';
  const seats    = params.get('seats')    || 'F3, F4';
  const total    = params.get('total')    || '390';
  const category = params.get('category') || 'Normal';

  // Movie info update
  document.querySelector('.ticket-emoji').textContent = emoji;
  document.querySelector('.ticket-movie-info h2').textContent = movie;
  document.querySelector('.ticket-movie-info p').textContent = genre + ' • ' + lang + ' • UA';

  // Ticket details update — sab td-value elements
  const detailItems = document.querySelectorAll('.ticket-detail-item');
  detailItems.forEach(item => {
    const label = item.querySelector('.td-label').textContent.trim();
    const valueEl = item.querySelector('.td-value');

    if (label.includes('Seats'))  valueEl.textContent = seats;
    if (label.includes('Amount')) valueEl.textContent = '₹' + total;
  });
}

window.onload = function () {
  const bookingId = generateBookingId();
  document.getElementById('bookingId').textContent = bookingId;
  document.getElementById('barcodeText').textContent = bookingId;

  generateBarcode();
  loadConfirmationData(); // ✅ Dynamic data load karo
};

function downloadTicket() {
  alert('🎟️ Ticket download starting...\n\nNote: Real download ke liye backend integration chahiye hogi!');
}
