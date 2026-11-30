import { Router, Request, Response } from 'express';
import { db } from '../db/connection.js';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

router.get('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const rows = db.prepare(`
      SELECT f.*, c.name, c.sport_type, c.surface, c.court_type, c.hourly_rate, c.currency,
        c.address_street, c.address_city, c.address_state, c.address_postal_code, c.address_country,
        c.coordinates_lat, c.coordinates_lng, c.amenities, c.opening_hours,
        c.contact_phone, c.contact_email, c.website, c.is_verified, c.average_rating, c.review_count,
        (SELECT url FROM court_images WHERE court_id = c.id ORDER BY is_primary DESC, sort_order LIMIT 1) as court_image
      FROM favorites f
      JOIN courts c ON f.court_id = c.id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `).all(userId) as any[];

    const favorites = rows.map(row => ({
      id: row.id,
      courtId: row.court_id,
      courtName: row.name,
      sportType: row.sport_type,
      surface: row.surface,
      courtType: row.court_type,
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
      images: row.court_image ? [row.court_image] : [],
      openingHours: JSON.parse(row.opening_hours),
      contactPhone: row.contact_phone,
      contactEmail: row.contact_email,
      website: row.website,
      isVerified: Boolean(row.is_verified),
      averageRating: row.average_rating,
      reviewCount: row.review_count,
      createdAt: row.created_at,
    }));

    res.json({ data: favorites, total: favorites.length });
  } catch (error) {
    console.error('List favorites error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to list favorites' });
  }
});

router.post('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { courtId } = req.body;
    const userId = req.user!.id;

    if (!courtId) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Court ID is required' });
    }

    const court = db.prepare('SELECT id FROM courts WHERE id = ?').get(courtId);
    if (!court) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Court not found' });
    }

    const existing = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND court_id = ?').get(userId, courtId);
    if (existing) {
      return res.status(409).json({ code: 'ALREADY_FAVORITE', message: 'Already in favorites' });
    }

    const favoriteId = uuidv4();
    db.prepare('INSERT INTO favorites (id, user_id, court_id, created_at) VALUES (?, ?, ?, ?)')
      .run(uuidv4(), userId, courtId, new Date().toISOString());

    res.status(201).json({ message: 'Added to favorites' });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to add favorite' });
  }
});

router.delete('/:courtId', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { courtId } = req.params;

    const result = db.prepare('DELETE FROM favorites WHERE user_id = ? AND court_id = ?').run(userId, courtId);

    if (result.changes === 0) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Favorite not found' });
    }

    res.json({ message: 'Removed from favorites' });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to remove favorite' });
  }
});

router.get('/:courtId/check', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { courtId } = req.params;

    const favorite = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND court_id = ?').get(userId, courtId);
    res.json({ isFavorite: !!favorite });
  } catch (error) {
    console.error('Check favorite error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to check favorite' });
  }
});

export default router;