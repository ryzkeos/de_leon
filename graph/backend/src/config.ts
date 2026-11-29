import dotenv from 'dotenv';
import * as path from 'path';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4023', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  dbPath: process.env.DB_PATH || './data/court_finder.sqlite',
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:6023',
  osmDir: path.resolve(process.cwd(), process.env.OSM_DIR || '../osm'),
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 1000,       // general browsing
    maxAuthRequests: 30,     // login / register attempts
  },
};