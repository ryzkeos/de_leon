import dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';
dotenv.config();

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  port: parseInt(process.env.PORT || '4023', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  dbPath: process.env.DB_PATH || './data/court_finder.sqlite',
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:6023',
  seedAdmin: {
    email: (process.env.SEED_ADMIN_EMAIL || 'admin@local.com').trim().toLowerCase(),
    password: process.env.SEED_ADMIN_PASSWORD || 'admin777',
    name: process.env.SEED_ADMIN_NAME?.trim() || 'John Ruenz',
  },
  // Where the demo courts are placed once OSM data is imported
  seedRegion: {
    city: process.env.SEED_CITY?.trim() || 'Valenzuela',
    state: process.env.SEED_STATE?.trim() || 'Metro Manila',
    country: process.env.SEED_COUNTRY?.trim() || 'Philippines',
  },
  osmDir: path.resolve(backendRoot, process.env.OSM_DIR || 'osm'),
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 1000,       // general browsing
    maxAuthRequests: 30,     // login / register attempts
  },
};