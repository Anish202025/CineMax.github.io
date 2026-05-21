const seatConfig = [
  { rowLabel: 'A', type: 'recliner', price: 500, seats: 8, bookedSeats: [2, 5] },
  { rowLabel: 'B', type: 'recliner', price: 500, seats: 8, bookedSeats: [1, 7] },
  { rowLabel: 'C', type: 'premium',  price: 300, seats: 10, bookedSeats: [3, 6, 9] },
  { rowLabel: 'D', type: 'premium',  price: 300, seats: 10, bookedSeats: [2, 8] },
  { rowLabel: 'E', type: 'premium',  price: 300, seats: 10, bookedSeats: [5] },
  { rowLabel: 'F', type: 'normal',   price: 180, seats: 12, bookedSeats: [1, 4, 9, 11] },
  { rowLabel: 'G', type: 'normal',   price: 180, seats: 12, bookedSeats: [3, 7] },
  { rowLabel: 'H', type: 'normal',   price: 180, seats: 12, bookedSeats: [2, 6, 10] },
  { rowLabel: 'I', type: 'normal',   price: 180, seats: 12, bookedSeats: [5, 8] },
];

let selectedSeats = [];

function generateSeats() {
  const seatMap = document.getElementById('seatMap');
  seatMap.innerHTML = '';
  let lastType = '';

  seatConfig.forEach(row => {
    if (row.type !== lastType) {
      const catDiv = document.createElement('div');
      catDiv.className = 'row-category';
      catDiv.textContent = row.type.toUpperCase() + ' — ₹' + row.price;
      seatMap.appendChild(catDiv);
      lastType = row.type;
    }

    const rowDiv = document.createElement('div');
    rowDiv.className = 'seat-row';

    const label = document.createElement('div');
    label.className = 'row-label';
    label.textContent = row.rowLabel;
    rowDiv.appendChild(label);

    const seatsDiv = document.createElement('div');
    seatsDiv.className = 'seats-in-row';

    for (let i = 1; i <= row.seats; i++) {
      if (i === Math.floor(row.seats / 2) + 1) {
        const aisle = document.createElement('div');
        aisle.className = 'aisle';
        seatsDiv.appendChild(aisle);
      }

      const seatId = row.rowLabel + i;
      const isBooked = row.bookedSeats.includes(i);

      const seat = document.createElement('button');
      seat.className = `seat ${row.type}-seat ${isBooked ? 'booked' : 'available'}`;
      seat.textContent = i;
      seat.id = seatId;
      seat.disabled = isBooked;

      if (!isBooked) {
        seat.addEventListener('click', () => toggleSeat(seat, seatId, row.price, row.type, row.rowLabel, i));
      }

      seatsDiv.appendChild(seat);
    }

    rowDiv.appendChild(seatsDiv);
    seatMap.appendChild(rowDiv);
  });
}

function toggleSeat(seatEl, seatId, price, type, rowLabel, seatNum) {
  const index = selectedSeats.findIndex(s => s.id === seatId);

  if (index === -1) {
    selectedSeats.push({ id: seatId, price, type, label: rowLabel + seatNum });
    seatEl.classList.remove('available');
    seatEl.classList.add('selected');
  } else {
    selectedSeats.splice(index, 1);
    seatEl.classList.remove('selected');
    seatEl.classList.add('available');
  }

  updateSummary();
}

function updateSummary() {
  const total = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const seatLabels = selectedSeats.map(s => s.label).join(', ');
  const count = selectedSeats.length;

  document.getElementById('summarySeats').textContent =
    count > 0 ? 'Seats: ' + seatLabels : 'No seats selected';

  document.getElementById('summaryCount').textContent =
    count > 0 ? count + ' seat' + (count > 1 ? 's' : '') + ' selected' : '';

  document.getElementById('totalPrice').textContent = '₹' + total;

  const btn = document.getElementById('proceedBtn');
  btn.disabled = count === 0;
}

// ✅ FIX: Proceed button - sab data URL mein pass karo
document.getElementById('proceedBtn').addEventListener('click', function () {
  if (selectedSeats.length === 0) return;

  // Movie info jo seats.html ko mili thi URL se
  const movieParams = new URLSearchParams(window.location.search);
  const movie = movieParams.get('movie') || 'Thunder Force Rising';
  const genre = movieParams.get('genre') || 'Action / Sci-Fi';
  const emoji = movieParams.get('emoji') || '🦸';
  const lang  = movieParams.get('lang')  || 'Hindi';

  // Seat info
  const seatIds    = selectedSeats.map(s => s.label).join(',');
  const totalPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const count      = selectedSeats.length;

  // Category — jo pehli selected seat ki type hai
  const categoryMap = { recliner: 'Recliner', premium: 'Premium', normal: 'Normal' };
  const category = categoryMap[selectedSeats[0].type] || 'Normal';

  // Convenience fee
  const convFee = 15 * count;

  const params = new URLSearchParams({
    movie, genre, emoji, lang,
    seats: seatIds,
    count: count,
    ticketPrice: totalPrice,
    convFee: convFee,
    total: totalPrice + convFee,
    category: category,
  });

  window.location.href = 'checkout.html?' + params.toString();
});

generateSeats();

function loadMovieFromURL() {
  const params = new URLSearchParams(window.location.search);
  const movie = params.get('movie') || 'Thunder Force Rising';
  const genre = params.get('genre') || 'Action / Sci-Fi';
  const emoji = params.get('emoji') || '🦸';
  const lang  = params.get('lang')  || 'Hindi';

  document.querySelector('.movie-info-left h2').textContent = movie;
  document.querySelector('.movie-info-left p').textContent = genre + ' | ' + lang + ' | 2h 15min';
  document.querySelector('.movie-emoji').textContent = emoji;
}

loadMovieFromURL();
