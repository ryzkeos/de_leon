import { Router, Request, Response } from 'express';
import { db } from '../db/connection.js';
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { z } from 'zod';
import { validateQuery } from '../middleware/validation.js';

const router = Router();

const searchQuerySchema = z.object({
  q: z.string().optional().default(''),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(12),
  sportType: z.string().optional(),
  courtType: z.string().optional(),
  surface: z.string().optional(),
  priceMin: z.coerce.number().optional(),
  priceMax: z.coerce.number().optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radius: z.coerce.number().default(10),
});

router.get('/courts', validateQuery(searchQuerySchema), async (req: Request, res: Response) => {
  try {
    const { q, page, pageSize, sportType, courtType, surface, priceMin, priceMax, lat, lng, radius } = req.query as any;

    let where = 'WHERE 1=1';
    const params: any[] = [];

    // An empty query browses by filters only.
    if (q && q.trim().length > 0) {
      where += ` AND (c.name LIKE ? OR c.description LIKE ? OR c.address_city LIKE ? OR c.address_state LIKE ?)`;
      const searchTerm = `%${q.trim()}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (sportType) { where += ' AND c.sport_type = ?'; params.push(sportType); }
    if (courtType) { where += ' AND c.court_type = ?'; params.push(courtType); }
    if (surface) { where += ' AND c.surface = ?'; params.push(surface); }
    if (priceMin) { where += ' AND c.hourly_rate >= ?'; params.push(priceMin); }
    if (priceMax) { where += ' AND c.hourly_rate <= ?'; params.push(priceMax); }

    if (lat && lng) {
      const latNum = parseFloat(lat);
      const lngNum = parseFloat(lng);
      const radiusNum = parseFloat(radius) || 10;
      where += ` AND (6371 * acos(cos(radians(?)) * cos(radians(c.coordinates_lat)) * cos(radians(c.coordinates_lng) - radians(?)) + sin(radians(?)) * sin(radians(c.coordinates_lat)))) <= ?`;
      params.push(String(latNum), String(lngNum), String(latNum), String(radiusNum));
    }

    const total = (db.prepare(`SELECT COUNT(*) as total FROM courts c ${where}`).get(...params) as any).total;

    const offset = (page - 1) * pageSize;
    const rows = db.prepare(`
      SELECT c.* FROM courts c ${where}
      ORDER BY c.average_rating DESC, c.review_count DESC
      LIMIT ? OFFSET ?
    `).all(...params, pageSize, offset) as any[];

    const courts = rows.map(row => ({
      id: row.id,
      name: row.name,
      sportType: row.sport_type,
      courtType: row.court_type,
      surface: row.surface,
      hourlyRate: row.hourly_rate,
      currency: row.currency,
      address: {
        street: row.address_street,
        city: row.address_city,
        state: row.address_state,
        postalCode: row.address_postal_code,
        country: row.address_country,
      },
      coordinates: { lat: row.coordinates_lat, lng: row.coordinates_lng },
      amenities: JSON.parse(row.amenities || '[]'),
      images: [] as string[],
      isVerified: Boolean(row.is_verified),
      averageRating: row.average_rating,
      reviewCount: row.review_count,
      createdAt: row.created_at,
    }));

    const images = db.prepare('SELECT court_id, url FROM court_images WHERE is_primary = 1').all() as any[];
    const imageMap = new Map(images.map(i => [i.court_id, i.url]));
    courts.forEach(c => c.images = imageMap.get(c.id) ? [imageMap.get(c.id)] : []);

    res.json({
      data: courts,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('Search courts error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Search failed' });
  }
});

router.get('/nearby', async (req: Request, res: Response) => {
  try {
    const lat = req.query.lat as string;
    const lng = req.query.lng as string;
    const radius = req.query.radius as string;
    if (!lat || !lng) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'lat and lng are required' });
    }

    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    const radiusNum = parseFloat(radius || '10');

    const rows = db.prepare(`
      SELECT c.*,
        (6371 * acos(cos(radians(?)) * cos(radians(coordinates_lat)) * cos(radians(coordinates_lng) - radians(?)) + sin(radians(?)) * sin(radians(coordinates_lat)))) as distance
      FROM courts c
      WHERE (6371 * acos(cos(radians(?)) * cos(radians(coordinates_lat)) * cos(radians(coordinates_lng) - radians(?)) + sin(radians(?)) * sin(radians(coordinates_lat)))) <= ?
      ORDER BY distance ASC
      LIMIT 20
    `).all(latNum, lngNum, latNum, latNum, lngNum, latNum, radiusNum) as any[];

    const courts = rows.map(row => ({
      id: row.id,
      name: row.name,
      sportType: row.sport_type,
      courtType: row.court_type,
      surface: row.surface,
      hourlyRate: row.hourly_rate,
      currency: row.currency,
      address: {
        street: row.address_street,
        city: row.address_city,
        state: row.address_state,
        postalCode: row.address_postal_code,
        country: row.address_country,
      },
      coordinates: { lat: row.coordinates_lat, lng: row.coordinates_lng },
      amenities: JSON.parse(row.amenities || '[]'),
      images: [] as string[],
      isVerified: Boolean(row.is_verified),
      averageRating: row.average_rating,
      reviewCount: row.review_count,
      distance: Math.round(row.distance * 10) / 10,
    }));

    const images = db.prepare('SELECT court_id, url FROM court_images WHERE is_primary = 1').all() as any[];
    const imageMap = new Map(images.map(i => [i.court_id, i.url]));
    courts.forEach(c => c.images = imageMap.get(c.id) ? [imageMap.get(c.id)] : []);

    res.json(courts);
  } catch (error) {
    console.error('Nearby search error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Nearby search failed' });
  }
});

export default router;