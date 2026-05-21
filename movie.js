const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJhMTY4ZTI5NjU1ZTVjMjFlMDhhMTY2ZjRmNzhmZDExNiIsIm5iZiI6MTc3ODIyNzQzMC44NjIwMDAyLCJzdWIiOiI2OWZkOThlNmEzODEzZjU5OGNhYTk3MTIiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.ELUCUHEurrJ6VDLFKAvkV-kYBdrWrYeC9lueZRuJoJ0';
const IMG_BASE = 'https://image.tmdb.org/t/p/w342';
const GENRES = {28:'Action',35:'Comedy',18:'Drama',27:'Horror',10749:'Romance',878:'Sci-Fi',12:'Adventure',80:'Crime',53:'Thriller'};

let allMovies = [];
let currentFilter = 'all';
let searchTimer;

async function fetchMovies(genreId = 'all') {
  const url = genreId === 'all'
    ? 'https://api.themoviedb.org/3/movie/popular?language=en-US&page=1'
    : `https://api.themoviedb.org/3/discover/movie?with_genres=${genreId}&sort_by=popularity.desc`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${TOKEN}` }
  });
  const data = await res.json();
  return data.results || [];
}

async function searchMoviesAPI(query) {
  const res = await fetch(`https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query)}`, {
    headers: { Authorization: `Bearer ${TOKEN}` }
  });
  const data = await res.json();
  return data.results || [];
}

function getGenreLabel(ids) {
  if (!ids) return '';
  return ids.slice(0, 2).map(id => GENRES[id] || '').filter(Boolean).join(' / ');
}

function renderMovies(movies) {
  const grid = document.getElementById('moviesGrid');
  const noResults = document.getElementById('noResults');

  if (!movies.length) {
    grid.innerHTML = '';
    noResults.style.display = 'block';
    return;
  }

  noResults.style.display = 'none';
  grid.innerHTML = movies.map(m => {
    const poster = m.poster_path
      ? `<img src="${IMG_BASE}${m.poster_path}" alt="${m.title}" style="width:100%;aspect-ratio:2/3;object-fit:cover;display:block;" />`
      : `<div class="movie-poster-placeholder">🎬</div>`;
    const rating = m.vote_average ? m.vote_average.toFixed(1) : 'N/A';
    const genreLabel = getGenreLabel(m.genre_ids);
    const safeTitle = m.title.replace(/'/g, "\\'");
    return `
      <div class="movie-card" data-genre="${m.genre_ids?.[0] || ''}">
        ${poster}
        <div class="movie-info">
          <div class="movie-title">${m.title}</div>
          <div class="movie-meta">
            <span class="movie-genre">${genreLabel}</span>
            <span class="movie-rating">⭐ ${rating}</span>
          </div>
          <div><span class="movie-lang">English</span></div>
          <button class="btn-book" onclick="bookMovie('${safeTitle}', '${genreLabel}', '🎬', 'English')">Book Tickets</button>
        </div>
      </div>`;
  }).join('');
}

async function filterMovies(genre,btn) {
  // Filter buttons active state
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  currentFilter = genre;
  document.getElementById('searchInput').value = '';

  // Genre ID map
  const genreMap = { all:'all', action:'28', comedy:'35', drama:'18', horror:'27', romance:'10749', scifi:'878' };
  const genreId = genreMap[genre] || 'all';

  grid_loading();
  allMovies = await fetchMovies(genreId);
  renderMovies(allMovies);
}

async function searchMovies() {
  const val = document.getElementById('searchInput').value.trim();
  clearTimeout(searchTimer);
  if (!val) { renderMovies(allMovies); return; }
  searchTimer = setTimeout(async () => {
    grid_loading();
    const results = await searchMoviesAPI(val);
    renderMovies(results);
  }, 400);
}

function grid_loading() {
  document.getElementById('moviesGrid').innerHTML = `
    <div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--muted);">
      Loading...
    </div>`;
  document.getElementById('noResults').style.display = 'none';
}

// Initial load
(async () => {
  grid_loading();
  allMovies = await fetchMovies('all');
  renderMovies(allMovies);
})();