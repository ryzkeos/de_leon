import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { uploadDir } from './middleware/upload.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import courtsRoutes from './routes/courts.js';
import bookingsRoutes from './routes/bookings.js';
import reviewsRoutes from './routes/reviews.js';
import favoritesRoutes from './routes/favorites.js';
import sportsRoutes from './routes/sports.js';
import searchRoutes from './routes/search.js';
import osmRoutes from './routes/osm.js';
import { pendingOsmFiles } from './osm/importer.js';
import { seedSystem } from './seed/system.js';

// The sports catalog is reference data the app reads, so make sure it exists. Safe to repeat.
seedSystem({ quiet: true });

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// General browsing limit — a single page of results can fan out into many
// requests (courts, images, reviews), so this needs headroom.
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Tight limit on credential endpoints to blunt brute-force attempts.
const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxAuthRequests,
  message: { code: 'RATE_LIMITED', message: 'Too many attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/logout' || req.path === '/me',
});

app.use(limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

app.use('/uploads', express.static(uploadDir));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/courts', courtsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/sports', sportsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/osm', osmRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`🏟️ Court Finder API running on http://localhost:${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
  const pending = pendingOsmFiles();
  if (pending.length > 0) console.log(`New or changed map files in ${config.osmDir}: ${pending.join(', ')}. Run npm run seed:info to import them.`);
});

export default app;