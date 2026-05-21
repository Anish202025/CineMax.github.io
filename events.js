function filterEvents(category, btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  const cards = document.querySelectorAll('.event-card');
  let count = 0;

  cards.forEach(card => {
    const match = category === 'all' || card.getAttribute('data-category') === category;
    card.style.display = match ? 'block' : 'none';
    if (match) count++;
  });

  document.getElementById('noResults').style.display = count === 0 ? 'block' : 'none';
}