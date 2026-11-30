import { Router, Request, Response } from 'express';
import { db } from '../db/connection.js';
import { authMiddleware, optionalAuth, AuthenticatedRequest, requireRole } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { arrayParam, booleanParam } from '../utils/query.js';
import { courtImagesUpload, courtsImagesDir } from '../middleware/upload.js';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import * as fs from 'fs';

const router = Router();

const courtQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(12),
  sportType: z.string().optional(),
  courtType: z.string().optional(),
  surface: z.string().optional(),
  amenities: arrayParam.optional(),
  priceMin: z.coerce.number().optional(),
  priceMax: z.coerce.number().optional(),
  date: z.string().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radius: z.coerce.number().default(10),
  sort: z.enum(['rating', 'price_asc', 'price_desc', 'distance', 'newest']).default('rating'),
  isVerified: booleanParam.optional(),
  hasAvailability: booleanParam.optional(),
});

const createCourtSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().min(10, 'Description must be at least 10 characters').max(2000),
  sportType: z.string().min(1),
  courtType: z.enum(['indoor', 'outdoor', 'covered']),
  surface: z.string().min(1),
  address: z.object({
    street: z.string().min(1),
    city: z.string().min(1),
    state: z.string().optional(),
    postalCode: z.string().min(1),
    country: z.string().default('Philippines'),
  }),
  coordinates: z.object({
    lat: z.number().default(0),
    lng: z.number().default(0),
  }),
  amenities: z.array(z.string()).default([]),
  hourlyRate: z.number().min(1).max(100000),
  currency: z.string().default('PHP'),
  openingHours: z.object({
    monday: z.object({ open: z.string(), close: z.string(), isClosed: z.boolean() }),
    tuesday: z.object({ open: z.string(), close: z.string(), isClosed: z.boolean() }),
    wednesday: z.object({ open: z.string(), close: z.string(), isClosed: z.boolean() }),
    thursday: z.object({ open: z.string(), close: z.string(), isClosed: z.boolean() }),
    friday: z.object({ open: z.string(), close: z.string(), isClosed: z.boolean() }),
    saturday: z.object({ open: z.string(), close: z.string(), isClosed: z.boolean() }),
    sunday: z.object({ open: z.string(), close: z.string(), isClosed: z.boolean() }),
  }),
  contactPhone: z.string().optional(),
  contactEmail: z.string().email().optional().or(z.literal('')),
  website: z.string().url().optional().or(z.literal('')),
});

const updateCourtSchema = createCourtSchema.partial().extend({
  imagesToDelete: z.array(z.string()).optional(),
});

/**
 * Multipart bodies arrive as strings. Structured fields are sent as JSON
 * text, so they are parsed back into objects before they reach the database.
 */
function parseJsonField<T>(value: any, fallback: T): T {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') return value as T;
  try {
    const parsed = JSON.parse(value);
    return parsed === null || parsed === undefined ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
}

/**
 * A date-only value (`YYYY-MM-DD`) is parsed as local midnight. Parsing it as
 * plain `new Date(value)` treats it as UTC and shifts the weekday for anyone
 * west of Greenwich.
 */
function weekdayFromDateString(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!match) {
    return new Date(date).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  }
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return parsed.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
}

function mapCourtRow(row: any) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    sportType: row.sport_type,
    courtType: row.court_type,
    surface: row.surface,
    address: {
      street: row.address_street,
      city: row.address_city,
      state: row.address_state,
      postalCode: row.address_postal_code,
      country: row.address_country,
    },
    coordinates: {
      lat: row.coordinates_lat,
      lng: row.coordinates_lng,
    },
    amenities: JSON.parse(row.amenities || '[]'),
    images: [] as string[],
    hourlyRate: row.hourly_rate,
    currency: row.currency,
    openingHours: JSON.parse(row.opening_hours),
    contactPhone: row.contact_phone,
    contactEmail: row.contact_email,
    website: row.website,
    ownerId: row.owner_id,
    isVerified: Boolean(row.is_verified),
    averageRating: row.average_rating,
    reviewCount: row.review_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

router.get('/', validateQuery(courtQuerySchema), async (req: Request, res: Response) => {
  try {
    const {
      page, pageSize, sportType, courtType, surface, amenities,
      priceMin, priceMax, date, startTime, endTime,
      lat, lng, radius, sort, isVerified, hasAvailability,
    } = req.query as any;

    let where = 'WHERE 1=1';
    const params: any[] = [];

    if (sportType) { where += ' AND sport_type = ?'; params.push(sportType); }
    if (courtType) { where += ' AND court_type = ?'; params.push(courtType); }
    if (surface) { where += ' AND surface = ?'; params.push(surface); }
    if (isVerified) { where += ' AND is_verified = 1'; }
    if (priceMin) { where += ' AND hourly_rate >= ?'; params.push(priceMin); }
    if (priceMax) { where += ' AND hourly_rate <= ?'; params.push(priceMax); }

    if (amenities && amenities.length > 0) {
      amenities.forEach((a: string) => {
        where += ' AND amenities LIKE ?';
        params.push(`%"${a}"%`);
      });
    }

    // Availability: keep only courts with no conflicting booking in the window.
    if (hasAvailability && date && startTime && endTime) {
      where += ` AND id NOT IN (
        SELECT court_id FROM bookings
        WHERE date = ? AND status != 'cancelled' AND start_time < ? AND end_time > ?
      )`;
      params.push(date, endTime, startTime);
    }

    let orderBy = 'ORDER BY average_rating DESC, review_count DESC';
    if (sort === 'price_asc') orderBy = 'ORDER BY hourly_rate ASC';
    else if (sort === 'price_desc') orderBy = 'ORDER BY hourly_rate DESC';
    else if (sort === 'newest') orderBy = 'ORDER BY created_at DESC';

    if (lat && lng) {
      const latNum = parseFloat(lat);
      const lngNum = parseFloat(lng);
      const radiusNum = parseFloat(radius) || 10;
      where += ` AND (6371 * acos(cos(radians(?)) * cos(radians(coordinates_lat)) * cos(radians(coordinates_lng) - radians(?)) + sin(radians(?)) * sin(radians(coordinates_lat)))) <= ?`;
      params.push(latNum, lngNum, latNum, radiusNum);
      if (sort === 'distance') {
        orderBy = `ORDER BY (6371 * acos(cos(radians(${latNum})) * cos(radians(coordinates_lat)) * cos(radians(coordinates_lng) - radians(${lngNum})) + sin(radians(${latNum})) * sin(radians(coordinates_lat)))) ASC`;
      }
    }

    // Count must run against the same filters as the page query, otherwise
    // `total` (and therefore the page count) disagrees with the rows returned.
    const countQuery = `SELECT COUNT(*) as total FROM courts ${where}`;
    const total = (db.prepare(countQuery).get(...params) as any).total;

    const offset = (page - 1) * pageSize;
    const courtsQuery = `SELECT * FROM courts ${where} ${orderBy} LIMIT ? OFFSET ?`;
    params.push(pageSize, offset);

    const rows = db.prepare(courtsQuery).all(...params) as any[];
    const courts = await Promise.all(rows.map(async row => {
      const court = mapCourtRow(row);
      const images = db.prepare('SELECT url FROM court_images WHERE court_id = ? ORDER BY is_primary DESC, sort_order').all(row.id) as any[];
      court.images = images.map(i => i.url);
      return court;
    }));

    res.json({
      data: courts,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('List courts error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to list courts' });
  }
});

router.get('/my-courts', authMiddleware, requireRole('court_owner', 'admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rows = db.prepare('SELECT * FROM courts WHERE owner_id = ? ORDER BY created_at DESC').all(req.user!.id) as any[];
    const courts = await Promise.all(rows.map(async row => {
      const court = mapCourtRow(row);
      const images = db.prepare('SELECT url FROM court_images WHERE court_id = ? ORDER BY is_primary DESC, sort_order').all(row.id) as any[];
      court.images = images.map(i => i.url);
      return court;
    }));
    res.json({ data: courts, total: courts.length, page: 1, pageSize: courts.length, totalPages: 1 });
  } catch (error) {
    console.error('My courts error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to get courts' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const row = db.prepare('SELECT * FROM courts WHERE id = ?').get(req.params.id) as any;
    if (!row) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Court not found' });
    }
    const court = mapCourtRow(row);
    const images = db.prepare('SELECT url FROM court_images WHERE court_id = ? ORDER BY is_primary DESC, sort_order').all(row.id) as any[];
    court.images = images.map(i => i.url);
    res.json(court);
  } catch (error) {
    console.error('Get court error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to get court' });
  }
});

router.post('/', authMiddleware, requireRole('court_owner', 'admin'), courtImagesUpload, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const courtId = uuidv4();
    const now = new Date().toISOString();
    const files = (req.files as Express.Multer.File[]) || [];

    const { name, description, sportType, courtType, surface, hourlyRate, currency, contactPhone, contactEmail, website } = req.body;

    const address = parseJsonField(req.body.address, {
      street: '', city: '', state: '', postalCode: '', country: 'Philippines',
    });
    const coordinates = parseJsonField(req.body.coordinates, { lat: 0, lng: 0 });
    const amenities = parseJsonField<string[]>(req.body.amenities, []);
    const openingHours = parseJsonField<Record<string, any>>(req.body.openingHours, {});

    if (!name || !description || !sportType || !courtType || !surface) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Name, description, sport type, court type, and surface are required.',
      });
    }

    db.prepare(`
      INSERT INTO courts (id, name, description, sport_type, court_type, surface, address_street, address_city, address_state, address_postal_code, address_country, coordinates_lat, coordinates_lng, amenities, hourly_rate, currency, opening_hours, contact_phone, contact_email, website, owner_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      courtId, name, description, sportType, courtType, surface,
      address.street, address.city, address.state || null, address.postalCode, address.country || 'Philippines',
      Number(coordinates.lat) || 0, Number(coordinates.lng) || 0, JSON.stringify(amenities),
      Number(hourlyRate) || 0, currency || 'PHP', JSON.stringify(openingHours),
      contactPhone || null, contactEmail || null, website || null,
      req.user!.id, now, now
    );

    files.forEach((file, index) => {
      const imageId = uuidv4();
      const imageUrl = `/uploads/courts/${file.filename}`;
      db.prepare(`
        INSERT INTO court_images (id, court_id, url, is_primary, sort_order, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(imageId, courtId, imageUrl, index === 0 ? 1 : 0, index, now);
    });

    res.status(201).json({ id: courtId, message: 'Court created successfully' });
  } catch (error) {
    console.error('Create court error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to create court' });
  }
});

router.patch('/:id', authMiddleware, requireRole('court_owner', 'admin'), courtImagesUpload, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const courtId = req.params.id;
    const files = (req.files as Express.Multer.File[]) || [];

    const court = db.prepare('SELECT * FROM courts WHERE id = ?').get(courtId) as any;
    if (!court) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Court not found' });
    }

    if (court.owner_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized to update this court' });
    }

    const { name, description, sportType, courtType, surface, hourlyRate, currency, contactPhone, contactEmail, website } = req.body;

    const address = parseJsonField<any>(req.body.address, null);
    const coordinates = parseJsonField<any>(req.body.coordinates, null);
    const amenities = parseJsonField<string[] | undefined>(req.body.amenities, undefined);
    const openingHours = parseJsonField<Record<string, any> | undefined>(req.body.openingHours, undefined);
    const imagesToDelete = parseJsonField<string[]>(req.body.imagesToDelete, []);

    const updates: string[] = [];
    const params: any[] = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (sportType !== undefined) { updates.push('sport_type = ?'); params.push(sportType); }
    if (courtType !== undefined) { updates.push('court_type = ?'); params.push(courtType); }
    if (surface !== undefined) { updates.push('surface = ?'); params.push(surface); }
    if (address) { updates.push('address_street = ?, address_city = ?, address_state = ?, address_postal_code = ?, address_country = ?'); params.push(address.street, address.city, address.state || null, address.postalCode, address.country || 'Philippines'); }
    if (coordinates) { updates.push('coordinates_lat = ?, coordinates_lng = ?'); params.push(Number(coordinates.lat) || 0, Number(coordinates.lng) || 0); }
    if (amenities !== undefined) { updates.push('amenities = ?'); params.push(JSON.stringify(amenities)); }
    if (hourlyRate !== undefined) { updates.push('hourly_rate = ?'); params.push(Number(hourlyRate) || 0); }
    if (currency !== undefined) { updates.push('currency = ?'); params.push(currency); }
    if (openingHours !== undefined) { updates.push('opening_hours = ?'); params.push(JSON.stringify(openingHours)); }
    if (contactPhone !== undefined) { updates.push('contact_phone = ?'); params.push(contactPhone || null); }
    if (contactEmail !== undefined) { updates.push('contact_email = ?'); params.push(contactEmail || null); }
    if (website !== undefined) { updates.push('website = ?'); params.push(website || null); }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      params.push(new Date().toISOString());
      params.push(courtId);
      db.prepare(`UPDATE courts SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    }

    if (imagesToDelete.length > 0) {
      for (const url of imagesToDelete) {
        const filename = path.basename(url);
        const filepath = path.join(courtsImagesDir, filename);
        if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
        db.prepare('DELETE FROM court_images WHERE court_id = ? AND url = ?').run(courtId, url);
      }
    }

    if (files.length > 0) {
      const existingImages = db.prepare('SELECT COUNT(*) as total FROM court_images WHERE court_id = ?').get(courtId) as any;
      const hasImages = existingImages.total > 0;

      files.forEach((file, index) => {
        const imageId = uuidv4();
        const imageUrl = `/uploads/courts/${file.filename}`;
        const isPrimary = !hasImages && index === 0 ? 1 : 0;
        db.prepare(`
          INSERT INTO court_images (id, court_id, url, is_primary, sort_order, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(imageId, courtId, imageUrl, isPrimary, index, new Date().toISOString());
      });
    }

    res.json({ message: 'Court updated successfully' });
  } catch (error) {
    console.error('Update court error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to update court' });
  }
});

router.delete('/:id', authMiddleware, requireRole('court_owner', 'admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const courtId = req.params.id;
    const court = db.prepare('SELECT * FROM courts WHERE id = ?').get(courtId) as any;
    if (!court) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Court not found' });
    }
    if (court.owner_id !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized to delete this court' });
    }
    const images = db.prepare('SELECT url FROM court_images WHERE court_id = ?').all(courtId) as any[];
    images.forEach(img => {
      const filename = path.basename(img.url);
      const filepath = path.join(courtsImagesDir, filename);
      if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
    });
    db.prepare('DELETE FROM courts WHERE id = ?').run(courtId);
    res.json({ message: 'Court deleted successfully' });
  } catch (error) {
    console.error('Delete court error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to delete court' });
  }
});

router.get('/:id/availability', async (req: Request, res: Response) => {
  try {
    const date = req.query.date as string;
    if (!date) {
      return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Date is required' });
    }
    const court = db.prepare('SELECT * FROM courts WHERE id = ?').get(req.params.id) as any;
    if (!court) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Court not found' });
    }
    const openingHours = JSON.parse(court.opening_hours);
    const dayName = weekdayFromDateString(date);
    const dayHours = openingHours[dayName];
    if (!dayHours || dayHours.isClosed) {
      return res.json([]);
    }
    const start = dayHours.open;
    const end = dayHours.close;
    const slots: any[] = [];
    let current = start;
    while (current < end) {
      const nextHour = String(parseInt(current.split(':')[0]) + 1).padStart(2, '0') + ':00';
      if (nextHour > end) break;
      const booking = db.prepare('SELECT id FROM bookings WHERE court_id = ? AND date = ? AND start_time = ? AND status != ?').get(req.params.id, date, current, 'cancelled');
      slots.push({
        id: uuidv4(),
        courtId: court.id,
        date,
        startTime: current,
        endTime: nextHour,
        status: booking ? 'booked' : 'available',
        price: court.hourly_rate,
        bookedBy: booking ? 'someone' : undefined,
      });
      current = nextHour;
    }
    res.json(slots);
  } catch (error) {
    console.error('Get availability error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to get availability' });
  }
});

router.post('/:id/images', authMiddleware, requireRole('court_owner', 'admin'), courtImagesUpload, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const courtId = req.params.id;
    const files = req.files as Express.Multer.File[];
    const court = db.prepare('SELECT * FROM courts WHERE id = ?').get(courtId) as any;
    if (!court || (court.owner_id !== req.user!.id && req.user!.role !== 'admin')) {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized' });
    }
    const now = new Date().toISOString();
    const existingCount = (db.prepare('SELECT COUNT(*) as c FROM court_images WHERE court_id = ?').get(courtId) as any).c;
    if (existingCount + files.length > 10) {
      return res.status(400).json({ code: 'TOO_MANY_IMAGES', message: 'Maximum 10 images per court' });
    }
    files.forEach((file, index) => {
      const imageId = uuidv4();
      const imageUrl = `/uploads/courts/${file.filename}`;
      db.prepare(`
        INSERT INTO court_images (id, court_id, url, is_primary, sort_order, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(imageId, courtId, imageUrl, existingCount === 0 && index === 0 ? 1 : 0, existingCount + index, now);
    });
    res.json({ message: 'Images uploaded successfully' });
  } catch (error) {
    console.error('Upload images error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to upload images' });
  }
});

router.delete('/:id/images/:imageId', authMiddleware, requireRole('court_owner', 'admin'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const courtId = req.params.id;
    const imageId = req.params.imageId;
    const court = db.prepare('SELECT * FROM courts WHERE id = ?').get(courtId) as any;
    if (!court || (court.owner_id !== req.user!.id && req.user!.role !== 'admin')) {
      return res.status(403).json({ code: 'FORBIDDEN', message: 'Not authorized' });
    }
    const image = db.prepare('SELECT * FROM court_images WHERE id = ? AND court_id = ?').get(imageId, courtId) as any;
    if (!image) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Image not found' });
    }
    const filename = path.basename(image.url);
    const filepath = path.join(courtsImagesDir, filename);
    if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
    db.prepare('DELETE FROM court_images WHERE id = ?').run(imageId);
    res.json({ message: 'Image deleted' });
  } catch (error) {
    console.error('Delete image error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to delete image' });
  }
});

export default router;