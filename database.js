const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'bookingapp.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDB() {
  // ── Users ──────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      email       TEXT    NOT NULL UNIQUE,
      password    TEXT    NOT NULL,
      phone       TEXT,
      avatar      TEXT    DEFAULT 'default.png',
      role        TEXT    DEFAULT 'user',
      created_at  TEXT    DEFAULT (datetime('now'))
    );
  `);

  // ── Movies ─────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS movies (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT    NOT NULL,
      description TEXT,
      genre       TEXT,
      language    TEXT    DEFAULT 'Hindi',
      duration    INTEGER,
      rating      REAL    DEFAULT 0,
      poster      TEXT,
      trailer_url TEXT,
      release_date TEXT,
      status      TEXT    DEFAULT 'now_showing'
    );
  `);

  // ── Shows ──────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS shows (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      movie_id    INTEGER NOT NULL,
      show_date   TEXT    NOT NULL,
      show_time   TEXT    NOT NULL,
      hall        TEXT    DEFAULT 'Hall 1',
      price       REAL    NOT NULL DEFAULT 200,
      FOREIGN KEY (movie_id) REFERENCES movies(id)
    );
  `);

  // ── Seats ──────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS seats (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      show_id     INTEGER NOT NULL,
      seat_number TEXT    NOT NULL,
      row_label   TEXT    NOT NULL,
      category    TEXT    DEFAULT 'normal',
      status      TEXT    DEFAULT 'available',
      FOREIGN KEY (show_id) REFERENCES shows(id)
    );
  `);

  // ── Movie Bookings ─────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS movie_bookings (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_ref   TEXT    NOT NULL UNIQUE,
      user_id       INTEGER NOT NULL,
      show_id       INTEGER NOT NULL,
      seats         TEXT    NOT NULL,
      total_amount  REAL    NOT NULL,
      payment_status TEXT   DEFAULT 'pending',
      booked_at     TEXT    DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (show_id) REFERENCES shows(id)
    );
  `);

  // ── Food Categories ────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS food_categories (
      id    INTEGER PRIMARY KEY AUTOINCREMENT,
      name  TEXT    NOT NULL,
      icon  TEXT
    );
  `);

  // ── Food Items ─────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS food_items (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name        TEXT    NOT NULL,
      description TEXT,
      price       REAL    NOT NULL,
      image       TEXT,
      is_veg      INTEGER DEFAULT 1,
      is_available INTEGER DEFAULT 1,
      rating      REAL    DEFAULT 4.0,
      FOREIGN KEY (category_id) REFERENCES food_categories(id)
    );
  `);

  // ── Food Orders ────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS food_orders (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      order_ref     TEXT    NOT NULL UNIQUE,
      user_id       INTEGER NOT NULL,
      items         TEXT    NOT NULL,
      total_amount  REAL    NOT NULL,
      delivery_type TEXT    DEFAULT 'delivery',
      address       TEXT,
      status        TEXT    DEFAULT 'pending',
      ordered_at    TEXT    DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // ── Hotels ─────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS hotels (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      location    TEXT    NOT NULL,
      description TEXT,
      star_rating INTEGER DEFAULT 3,
      image       TEXT,
      amenities   TEXT,
      check_in    TEXT    DEFAULT '12:00',
      check_out   TEXT    DEFAULT '11:00'
    );
  `);

  // ── Hotel Rooms ────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS hotel_rooms (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id    INTEGER NOT NULL,
      room_type   TEXT    NOT NULL,
      description TEXT,
      price_per_night REAL NOT NULL,
      max_guests  INTEGER DEFAULT 2,
      image       TEXT,
      amenities   TEXT,
      available_count INTEGER DEFAULT 10,
      FOREIGN KEY (hotel_id) REFERENCES hotels(id)
    );
  `);

  // ── Hotel Bookings ─────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS hotel_bookings (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_ref   TEXT    NOT NULL UNIQUE,
      user_id       INTEGER NOT NULL,
      room_id       INTEGER NOT NULL,
      check_in_date TEXT    NOT NULL,
      check_out_date TEXT   NOT NULL,
      guests        INTEGER DEFAULT 1,
      total_amount  REAL    NOT NULL,
      special_req   TEXT,
      payment_status TEXT   DEFAULT 'pending',
      booked_at     TEXT    DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (room_id) REFERENCES hotel_rooms(id)
    );
  `);

  // ── Offers ─────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS offers (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      code        TEXT    NOT NULL UNIQUE,
      description TEXT,
      discount_pct REAL   DEFAULT 10,
      max_discount REAL   DEFAULT 500,
      min_amount  REAL    DEFAULT 100,
      applies_to  TEXT    DEFAULT 'all',
      expiry_date TEXT,
      is_active   INTEGER DEFAULT 1
    );
  `);

  // ── Seed Data ──────────────────────────────────────────────────────────
  seedData();
  console.log('✅ Database initialized successfully');
}

function seedData() {
  // Seed movies
  const movieCount = db.prepare('SELECT COUNT(*) as c FROM movies').get().c;
  if (movieCount === 0) {
    const insertMovie = db.prepare(`
      INSERT INTO movies (title, description, genre, language, duration, rating, poster, release_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const movies = [
      ['Pathaan', 'Shah Rukh Khan returns as a spy thriller', 'Action', 'Hindi', 146, 7.2, 'pathaan.jpg', '2023-01-25', 'now_showing'],
      ['Animal', 'A dark family drama action film', 'Action/Drama', 'Hindi', 201, 7.6, 'animal.jpg', '2023-12-01', 'now_showing'],
      ['Jawan', 'A high-octane action thriller', 'Action', 'Hindi', 169, 7.1, 'jawan.jpg', '2023-09-07', 'now_showing'],
      ['Dunki', 'A heartwarming comedy drama', 'Comedy/Drama', 'Hindi', 161, 6.8, 'dunki.jpg', '2023-12-22', 'coming_soon'],
      ['Fighter', 'Indian Air Force action spectacle', 'Action', 'Hindi', 166, 6.9, 'fighter.jpg', '2024-01-25', 'coming_soon'],
    ];
    movies.forEach(m => insertMovie.run(...m));

    // Seed shows
    const insertShow = db.prepare(`INSERT INTO shows (movie_id, show_date, show_time, hall, price) VALUES (?, ?, ?, ?, ?)`);
    for (let movieId = 1; movieId <= 3; movieId++) {
      ['10:00', '13:30', '17:00', '20:30'].forEach((time, i) => {
        insertShow.run(movieId, new Date().toISOString().split('T')[0], time, `Hall ${i + 1}`, 180 + i * 30);
      });
    }
  }

  // Seed food categories + items
  const catCount = db.prepare('SELECT COUNT(*) as c FROM food_categories').get().c;
  if (catCount === 0) {
    const insertCat = db.prepare('INSERT INTO food_categories (name, icon) VALUES (?, ?)');
    const categories = [
      ['Burgers', '🍔'], ['Pizza', '🍕'], ['Biryani', '🍛'],
      ['Beverages', '🥤'], ['Snacks', '🍿'], ['Desserts', '🍰'],
    ];
    categories.forEach(c => insertCat.run(...c));

    const insertItem = db.prepare(`
      INSERT INTO food_items (category_id, name, description, price, is_veg, rating)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const items = [
      [1, 'Classic Burger', 'Juicy beef patty with fresh veggies', 149, 0, 4.5],
      [1, 'Veg Burger', 'Crispy aloo tikki with mint chutney', 99, 1, 4.3],
      [1, 'Double Decker', 'Two patties, extra cheese & sauce', 199, 0, 4.7],
      [2, 'Margherita Pizza', 'Classic tomato & mozzarella', 249, 1, 4.4],
      [2, 'Chicken BBQ Pizza', 'Smoked chicken with BBQ sauce', 329, 0, 4.6],
      [2, 'Paneer Tikka Pizza', 'Indian spiced paneer on pizza', 299, 1, 4.5],
      [3, 'Chicken Biryani', 'Hyderabadi dum biryani', 249, 0, 4.8],
      [3, 'Veg Biryani', 'Aromatic basmati with mixed veggies', 199, 1, 4.3],
      [4, 'Cold Coffee', 'Rich creamy cold coffee', 99, 1, 4.5],
      [4, 'Fresh Lime Soda', 'Refreshing lime with soda', 69, 1, 4.2],
      [4, 'Mango Shake', 'Fresh Alphonso mango shake', 129, 1, 4.7],
      [5, 'Popcorn (Large)', 'Buttery caramel popcorn', 149, 1, 4.6],
      [5, 'Nachos & Dip', 'Crispy nachos with salsa', 129, 1, 4.4],
      [6, 'Chocolate Brownie', 'Warm fudgy brownie with ice cream', 159, 1, 4.8],
      [6, 'Gulab Jamun', 'Soft khoya balls in sugar syrup', 89, 1, 4.5],
    ];
    items.forEach(i => insertItem.run(...i));
  }

  // Seed hotels
  const hotelCount = db.prepare('SELECT COUNT(*) as c FROM hotels').get().c;
  if (hotelCount === 0) {
    const insertHotel = db.prepare(`
      INSERT INTO hotels (name, location, description, star_rating, amenities)
      VALUES (?, ?, ?, ?, ?)
    `);
    const hotels = [
      ['The Grand Ludhiana', 'Ferozepur Road, Ludhiana', 'Luxury 5-star hotel in the heart of Ludhiana', 5, 'Pool,Spa,Gym,Restaurant,WiFi,Parking'],
      ['Hotel City Inn', 'Mall Road, Ludhiana', 'Premium business hotel with modern amenities', 4, 'Restaurant,WiFi,AC,Parking,Gym'],
      ['Comfort Suites', 'GT Road, Ludhiana', 'Comfortable suites for extended stays', 3, 'WiFi,AC,Breakfast,Parking'],
      ['Hotel Taj Residency', 'Sarabha Nagar, Ludhiana', 'Boutique hotel with rooftop dining', 4, 'Rooftop Restaurant,WiFi,Spa,AC,Bar'],
      ['Budget Stay Inn', 'Bus Stand Road, Ludhiana', 'Clean and affordable accommodation', 2, 'WiFi,AC,TV'],
    ];
    hotels.forEach(h => insertHotel.run(...h));

    const insertRoom = db.prepare(`
      INSERT INTO hotel_rooms (hotel_id, room_type, description, price_per_night, max_guests, amenities, available_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const rooms = [
      [1, 'Deluxe Room', 'Spacious room with city view', 4999, 2, 'King Bed,Smart TV,Mini Bar,Jacuzzi', 10],
      [1, 'Suite', 'Luxury suite with separate living area', 9999, 4, 'King Bed,Living Room,Jacuzzi,Butler', 5],
      [1, 'Presidential Suite', 'Top floor presidential suite', 19999, 6, 'Full Floor,Private Pool,Kitchen,Butler', 2],
      [2, 'Standard Room', 'Comfortable standard room', 2499, 2, 'Queen Bed,TV,WiFi,AC', 15],
      [2, 'Deluxe Room', 'Upgraded room with breakfast', 3499, 2, 'King Bed,TV,WiFi,AC,Breakfast', 10],
      [3, 'Suite', 'Full suite with kitchen', 3999, 4, 'Kitchen,Living Room,2 Beds,WiFi', 8],
      [4, 'Rooftop Room', 'Room with rooftop terrace access', 3299, 2, 'Queen Bed,Rooftop Access,WiFi,AC', 6],
      [4, 'Deluxe Room', 'Elegant room with garden view', 2799, 2, 'King Bed,Garden View,WiFi,AC', 10],
      [5, 'Standard Room', 'Clean basic room', 999, 2, 'Double Bed,AC,WiFi', 20],
      [5, 'Deluxe Room', 'Better room with extras', 1499, 2, 'Queen Bed,AC,WiFi,TV', 10],
    ];
    rooms.forEach(r => insertRoom.run(...r));
  }

  // Seed offers
  const offerCount = db.prepare('SELECT COUNT(*) as c FROM offers').get().c;
  if (offerCount === 0) {
    const insertOffer = db.prepare(`
      INSERT INTO offers (code, description, discount_pct, max_discount, min_amount, applies_to, expiry_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const offers = [
      ['FIRST50', '50% off on your first booking', 50, 300, 200, 'all', '2024-12-31'],
      ['MOVIE20', '20% off on movie tickets', 20, 200, 300, 'movie', '2024-06-30'],
      ['FOOD15', '15% off on food orders', 15, 150, 200, 'food', '2024-06-30'],
      ['HOTEL10', '10% off on hotel bookings', 10, 500, 1000, 'hotel', '2024-12-31'],
      ['WEEKEND25', '25% off on weekends', 25, 400, 500, 'all', '2024-12-31'],
    ];
    offers.forEach(o => insertOffer.run(...o));
  }
}

module.exports = { db, initDB };
