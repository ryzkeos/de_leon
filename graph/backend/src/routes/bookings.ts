import { Router, Request, Response } from 'express';
import { db } from '../db/connection.js';
import { authMiddleware, optionalAuth, AuthenticatedRequest, requireRole } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

const bookingQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(10),
  // Comma separated list, e.g. "pending,confirmed".
  status: z.string().optional(),
  // Only bookings on or after this date.
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  // Only bookings strictly before this date.
  beforeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'] as const;

const createBookingSchema = z.object({
  courtId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

router.get('/', authMiddleware, validateQuery(bookingQuerySchema), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { page, pageSize, status, fromDate, beforeDate } = req.query as any;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    let where = 'WHERE 1=1';
    const params: any[] = [];

    if (isAdmin) {
      where += ' AND 1=1';
    } else {
      where += ' AND b.user_id = ?';
      params.push(userId);
    }

    if (status) {
      const statuses = String(status)
        .split(',')
        .map(value => value.trim())
        .filter(value => (BOOKING_STATUSES as readonly string[]).includes(value));

      if (statuses.length > 0) {
        where += ` AND b.status IN (${statuses.map(() => '?').join(', ')})`;
        params.push(...statuses);
      }
    }

    if (fromDate) {
      where += ' AND b.date >= ?';
      params.push(fromDate);
    }

    if (beforeDate) {
      where += ' AND b.date < ?';
      params.push(beforeDate);
    }

    const total = (db.prepare(`SELECT COUNT(*) as total FROM bookings b ${where}`).get(...params) as any).total;

    const offset = (page - 1) * pageSize;
    const rows = db.prepare(`
      SELECT b.*, c.name as court_name, c.sport_type, c.address_city, c.address_state, c.hourly_rate, c.currency,
        (SELECT url FROM court_images WHERE court_id = c.id ORDER BY is_primary DESC, sort_order LIMIT 1) as court_image
      FROM bookings b
      JOIN courts c ON b.court_id = c.id
      ${where}
      ORDER BY b.date DESC, b.start_time DESC
      LIMIT ? OFFSET ?
    `).all(...params, pageSize, offset) as any[];

    const bookings = rows.map(row => ({
      id: row.id,
      courtId: row.court_id,
      courtName: row.court_name,
      courtSportType: row.sport_type,
      courtImage: row.court_image || null,
      courtLocation: `${row.address_city}, ${row.address_state}`,
      date: row.date,
      startTime: row.start_time,
      endTime: row.end_time,
      totalPrice: row.total_price,
      currency: row.currency,
      status: row.status,
      paymentStatus: row.payment_status,
      paymentMethod: row.payment_method,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    res.json({
      data: bookings,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('List bookings error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to list bookings' });
  }
});

router.get('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const row = db.prepare(`
      SELECT b.*, c.name as court_name, c.sport_type, c.address_street, c.address_city, c.address_state, c.address_postal_code, c.address_country, c.hourly_rate, c.currency, c.contact_phone, c.contact_email,
        (SELECT url FROM court_images WHERE court_id = c.id ORDER BY is_primary DESC, sort_order LIMIT 1) as court_image
      FROM bookings b
      JOIN courts c ON b.court_id = c.id
      WHERE b.id = ?
    `).get(req.params.id) as any;

    if (!row) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Booking not found' });
    }

    if (row.user_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized' });
    }

    const booking = {
      id: row.id,
      courtId: row.court_id,
      courtName: row.court_name,
      courtSportType: row.sport_type,
      courtImages: row.court_image ? [row.court_image] : [],
      courtAddress: {
        street: row.address_street,
        city: row.address_city,
        state: row.address_state,
        postalCode: row.address_postal_code,
        country: row.address_country,
      },
      date: row.date,
      startTime: row.start_time,
      endTime: row.end_time,
      totalPrice: row.total_price,
      currency: row.currency,
      status: row.status,
      paymentStatus: row.payment_status,
      paymentMethod: row.payment_method,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    res.json(booking);
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to get booking' });
  }
});

router.post('/', authMiddleware, validateBody(z.object({ courtId: z.string().uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), startTime: z.string().regex(/^\d{2}:\d{2}$/), endTime: z.string().regex(/^\d{2}:\d{2}$/) })), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { courtId, date, startTime, endTime } = req.body;
    const userId = req.user!.id;

    const court = db.prepare('SELECT * FROM courts WHERE id = ?').get(courtId) as any;
    if (!court) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Court not found' });
    }

    const existingBooking = db.prepare('SELECT id FROM bookings WHERE court_id = ? AND date = ? AND start_time = ? AND status != ?').get(courtId, date, startTime, 'cancelled');
    if (existingBooking) {
      return res.status(409).json({ code: 'SLOT_BOOKED', message: 'This time slot is already booked' });
    }

    const startHour = parseInt(startTime.split(':')[0]);
    const endHour = parseInt(endTime.split(':')[0]);
    const duration = endHour - startHour;
    if (duration <= 0) {
      return res.status(400).json({ code: 'INVALID_TIME', message: 'End time must be after start time' });
    }

    const totalPrice = court.hourly_rate * duration;

    const bookingId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO bookings (id, court_id, user_id, date, start_time, end_time, total_price, currency, status, payment_status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', 'pending', ?, ?)
    `).run(bookingId, courtId, userId, date, startTime, endTime, totalPrice, court.currency, now, now);

    const booking = {
      id: bookingId,
      courtId,
      date,
      startTime,
      endTime,
      totalPrice,
      currency: court.currency,
      status: 'confirmed',
      paymentStatus: 'pending',
      createdAt: now,
    };

    res.status(201).json(booking);
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to create booking' });
  }
});

router.post('/:id/cancel', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id) as any;
    if (!booking) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Booking not found' });
    }

    if (booking.user_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ code: 'ALREADY_CANCELLED', message: 'Booking already cancelled' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ code: 'ALREADY_COMPLETED', message: 'Cannot cancel completed booking' });
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?').run('cancelled', now, req.params.id);

    res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to cancel booking' });
  }
});

router.post('/:id/confirm', authMiddleware, requireRole('admin', 'court_owner'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const booking = db.prepare('SELECT b.*, c.owner_id FROM bookings b JOIN courts c ON b.court_id = c.id WHERE b.id = ?').get(req.params.id) as any;
    if (!booking) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Booking not found' });
    }

    if (booking.owner_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized' });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({ code: 'INVALID_STATUS', message: 'Only pending bookings can be confirmed' });
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?').run('confirmed', now, req.params.id);

    res.json({ message: 'Booking confirmed' });
  } catch (error) {
    console.error('Confirm booking error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to confirm booking' });
  }
});

router.post('/:id/complete', authMiddleware, requireRole('admin', 'court_owner'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const booking = db.prepare('SELECT b.*, c.owner_id FROM bookings b JOIN courts c ON b.court_id = c.id WHERE b.id = ?').get(req.params.id) as any;
    if (!booking) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Booking not found' });
    }

    if (booking.owner_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized' });
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({ code: 'INVALID_STATUS', message: 'Only confirmed bookings can be completed' });
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?').run('completed', now, req.params.id);

    res.json({ message: 'Booking completed' });
  } catch (error) {
    console.error('Complete booking error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to complete booking' });
  }
});

export default router;