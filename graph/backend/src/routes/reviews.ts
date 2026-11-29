import { Router, Request, Response } from 'express';
import { db } from '../db/connection.js';
import { authMiddleware, optionalAuth, AuthenticatedRequest, requireRole } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

const reviewQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(10),
  sort: z.enum(['newest', 'oldest', 'highest', 'lowest']).default('newest'),
});

const createReviewSchema = z.object({
  courtId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

router.get('/court/:courtId', validateQuery(reviewQuerySchema), async (req: Request, res: Response) => {
  try {
    const { page, pageSize, sort } = req.query as any;
    const { courtId } = req.params;

    const orderBy = sort === 'oldest' ? 'ASC' : sort === 'highest' ? 'DESC' : sort === 'lowest' ? 'ASC' : 'DESC';
    const orderColumn = sort === 'highest' || sort === 'lowest' ? 'rating' : 'created_at';

    const total = (db.prepare('SELECT COUNT(*) as total FROM reviews WHERE court_id = ?').get(courtId) as any).total;

    const offset = (page - 1) * pageSize;
    const rows = db.prepare(`
      SELECT r.*, u.name as user_name, u.avatar_url as user_avatar
      FROM reviews r
      JOIN users u ON r.user_id = u.id
      WHERE r.court_id = ?
      ORDER BY ${orderColumn} ${orderBy}
      LIMIT ? OFFSET ?
    `).all(courtId, pageSize, (page - 1) * pageSize) as any[];

    const reviews = rows.map(row => ({
      id: row.id,
      courtId: row.court_id,
      userId: row.user_id,
      userName: row.user_name,
      userAvatar: row.user_avatar,
      rating: row.rating,
      comment: row.comment,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    res.json({
      data: reviews,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('List reviews error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to list reviews' });
  }
});

router.post('/', authMiddleware, validateBody(createReviewSchema), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { courtId, rating, comment } = req.body;
    const userId = req.user!.id;

    const court = db.prepare('SELECT id FROM courts WHERE id = ?').get(courtId);
    if (!court) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Court not found' });
    }

    const existingReview = db.prepare('SELECT id FROM reviews WHERE court_id = ? AND user_id = ?').get(courtId, userId);
    if (existingReview) {
      return res.status(409).json({ code: 'ALREADY_REVIEWED', message: 'You have already reviewed this court' });
    }

    const completedBooking = db.prepare('SELECT id FROM bookings WHERE court_id = ? AND user_id = ? AND status = ?').get(courtId, userId, 'completed');
    if (!completedBooking) {
      return res.status(403).json({ code: 'NO_COMPLETED_BOOKING', message: 'You can only review courts you have booked and completed' });
    }

    const reviewId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO reviews (id, court_id, user_id, rating, comment, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(reviewId, courtId, userId, rating, comment || null, now, now);

    const reviewCount = (db.prepare('SELECT COUNT(*) as c FROM reviews WHERE court_id = ?').get(courtId) as any).c;
    const avgRating = (db.prepare('SELECT AVG(rating) as avg FROM reviews WHERE court_id = ?').get(courtId) as any).avg;
    db.prepare('UPDATE courts SET review_count = ?, average_rating = ? WHERE id = ?').run(reviewCount, Math.round(avgRating * 10) / 10, courtId);

    res.status(201).json({ id: reviewId, message: 'Review created successfully' });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to create review' });
  }
});

router.patch('/:id', authMiddleware, validateBody(createReviewSchema.partial()), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id) as any;
    if (!review) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Review not found' });
    }

    if (review.user_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized' });
    }

    const { rating, comment } = req.body;
    const updates: string[] = [];
    const params: any[] = [];

    if (rating !== undefined) { updates.push('rating = ?'); params.push(rating); }
    if (comment !== undefined) { updates.push('comment = ?'); params.push(comment); }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      params.push(new Date().toISOString());
      params.push(req.params.id);
      db.prepare(`UPDATE reviews SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    }

    const courtId = review.court_id;
    const reviewCount = (db.prepare('SELECT COUNT(*) as c FROM reviews WHERE court_id = ?').get(courtId) as any).c;
    const avgRating = (db.prepare('SELECT AVG(rating) as avg FROM reviews WHERE court_id = ?').get(courtId) as any).avg;
    db.prepare('UPDATE courts SET review_count = ?, average_rating = ? WHERE id = ?').run(reviewCount, Math.round(avgRating * 10) / 10, courtId);

    res.json({ message: 'Review updated' });
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to update review' });
  }
});

router.delete('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(req.params.id) as any;
    if (!review) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Review not found' });
    }

    if (review.user_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized' });
    }

    db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);

    const courtId = review.court_id;
    const reviewCount = (db.prepare('SELECT COUNT(*) as c FROM reviews WHERE court_id = ?').get(courtId) as any).c;
    const avgRating = reviewCount > 0
      ? (db.prepare('SELECT AVG(rating) as avg FROM reviews WHERE court_id = ?').get(courtId) as any).avg
      : 0;
    db.prepare('UPDATE courts SET review_count = ?, average_rating = ? WHERE id = ?').run(reviewCount, Math.round(avgRating * 10) / 10, courtId);

    res.json({ message: 'Review deleted' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to delete review' });
  }
});

export default router;