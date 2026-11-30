import Database from 'better-sqlite3';
import type { Database as DatabaseType } from 'better-sqlite3';
import { config } from '../config.js';
import * as fs from 'fs';
import * as path from 'path';

const dbDir = path.dirname(config.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db: DatabaseType = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar_url TEXT,
      phone TEXT,
      date_of_birth TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      preferred_sports TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Courts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS courts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      sport_type TEXT NOT NULL,
      court_type TEXT NOT NULL,
      surface TEXT NOT NULL,
      address_street TEXT NOT NULL,
      address_city TEXT NOT NULL,
      address_state TEXT,
      address_postal_code TEXT NOT NULL,
      address_country TEXT NOT NULL DEFAULT 'Philippines',
      coordinates_lat REAL NOT NULL DEFAULT 0,
      coordinates_lng REAL NOT NULL DEFAULT 0,
      amenities TEXT DEFAULT '[]',
      hourly_rate REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'PHP',
      opening_hours TEXT NOT NULL,
      contact_phone TEXT,
      contact_email TEXT,
      website TEXT,
      owner_id TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 0,
      average_rating REAL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Court images table
  db.exec(`
    CREATE TABLE IF NOT EXISTS court_images (
      id TEXT PRIMARY KEY,
      court_id TEXT NOT NULL,
      url TEXT NOT NULL,
      is_primary INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (court_id) REFERENCES courts(id) ON DELETE CASCADE
    )
  `);

  // Bookings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      court_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      total_price REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'PHP',
      status TEXT NOT NULL DEFAULT 'pending',
      payment_status TEXT NOT NULL DEFAULT 'pending',
      payment_method TEXT,
      payment_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (court_id) REFERENCES courts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Reviews table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      court_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (court_id) REFERENCES courts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Favorites table
  db.exec(`
    CREATE TABLE IF NOT EXISTS favorites (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      court_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (court_id) REFERENCES courts(id) ON DELETE CASCADE,
      UNIQUE(user_id, court_id)
    )
  `);

  // Sports info table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sports (
      type TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      rules TEXT,
      equipment TEXT DEFAULT '[]',
      court_dimensions_length REAL NOT NULL,
      court_dimensions_width REAL NOT NULL,
      court_dimensions_unit TEXT NOT NULL DEFAULT 'm',
      players_per_team INTEGER NOT NULL,
      popular_countries TEXT DEFAULT '[]',
      olympic_since INTEGER,
      governing_body TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // OpenStreetMap road network, filled by `npm run seed:info`
  db.exec(`
    CREATE TABLE IF NOT EXISTS osm_nodes (
      id INTEGER PRIMARY KEY,
      lat REAL NOT NULL,
      lng REAL NOT NULL
    );
    CREATE TABLE IF NOT EXISTS osm_segments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      way_id INTEGER NOT NULL,
      a INTEGER NOT NULL,
      b INTEGER NOT NULL,
      length_m REAL NOT NULL,
      name TEXT,
      highway TEXT NOT NULL,
      speed_kmh REAL NOT NULL,
      flags INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS osm_places (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      osm_type TEXT NOT NULL,
      osm_id INTEGER NOT NULL,
      name TEXT,
      sport TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      UNIQUE (osm_type, osm_id)
    );
    CREATE TABLE IF NOT EXISTS osm_sources (
      file TEXT PRIMARY KEY,
      size INTEGER NOT NULL,
      mtime_ms INTEGER NOT NULL,
      imported_at TEXT NOT NULL
    );
  `);

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_courts_sport_type ON courts(sport_type);
    CREATE INDEX IF NOT EXISTS idx_courts_owner_id ON courts(owner_id);
    CREATE INDEX IF NOT EXISTS idx_courts_coordinates ON courts(coordinates_lat, coordinates_lng);
    CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_court_id ON bookings(court_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
    CREATE INDEX IF NOT EXISTS idx_reviews_court_id ON reviews(court_id);
    CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
    CREATE INDEX IF NOT EXISTS idx_court_images_court_id ON court_images(court_id);
  `);

  db.exec(`
    UPDATE courts SET currency = 'PHP' WHERE currency <> 'PHP';
    UPDATE bookings SET currency = 'PHP' WHERE currency <> 'PHP';
  `);

  console.log('Database initialized successfully');
}

initializeDatabase();