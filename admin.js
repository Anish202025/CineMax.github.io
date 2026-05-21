function showSection(name, el) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  document.getElementById(name + 'Section').classList.add('active');
  if (el) el.classList.add('active');

  const titles = {
    dashboard: 'Dashboard',
    bookings: 'Bookings',
    movies: 'Movies',
    users: 'Users',
    events: 'Events',
    revenue: 'Revenue'
  };
  document.getElementById('pageTitle').textContent = titles[name] || name;
}

function searchTable(input, tableId) {
  const filter = input.value.toLowerCase();
  const rows = document.querySelectorAll('#' + tableId + ' tbody tr');

  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(filter) ? '' : 'none';
  });
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}