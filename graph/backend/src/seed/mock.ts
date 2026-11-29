import { db } from '../db/connection.js';
import { hashPassword } from '../utils/password.js';
import { v4 as uuidv4 } from 'uuid';
import { SPORTS, COURT_SURFACES, AMENITIES } from './sports-data.js';
import { seedAccounts, SEED_PASSWORD } from './admin.js';
import { isDirectRun } from './run-direct.js';

export const MOCK_OWNER_ID = 'seed-owner';

interface GeneratedCourt {
  id: string;
  name: string;
  description: string;
  sportType: string;
  courtType: string;
  surface: string;
  address: { street: string; city: string; state: string; postalCode: string; country: string };
  coordinates: { lat: number; lng: number };
  amenities: string[];
  hourlyRate: number;
  currency: string;
  openingHours: Record<string, { open: string; close: string; isClosed: boolean }>;
  contactPhone: string;
  contactEmail: string;
  website: string;
  ownerId: string;
  isVerified: boolean;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

function generateCourts(count = 100): GeneratedCourt[] {
  const courts: GeneratedCourt[] = [];
  const cities = [
    { city: 'New York', state: 'NY', country: 'USA', lat: 40.7128, lng: -74.0060 },
    { city: 'Los Angeles', state: 'CA', country: 'USA', lat: 34.0522, lng: -118.2437 },
    { city: 'Chicago', state: 'IL', country: 'USA', lat: 41.8781, lng: -87.6298 },
    { city: 'Houston', state: 'TX', country: 'USA', lat: 29.7604, lng: -95.3698 },
    { city: 'Phoenix', state: 'AZ', country: 'USA', lat: 33.4484, lng: -112.0740 },
    { city: 'Philadelphia', state: 'PA', country: 'USA', lat: 39.9526, lng: -75.1652 },
    { city: 'San Antonio', state: 'TX', country: 'USA', lat: 29.4241, lng: -98.4936 },
    { city: 'San Diego', state: 'CA', country: 'USA', lat: 32.7157, lng: -117.1611 },
    { city: 'Dallas', state: 'TX', country: 'USA', lat: 32.7767, lng: -96.7970 },
    { city: 'San Jose', state: 'CA', country: 'USA', lat: 37.3382, lng: -121.8863 },
    { city: 'London', state: '', country: 'UK', lat: 51.5074, lng: -0.1278 },
    { city: 'Manchester', state: '', country: 'UK', lat: 53.4808, lng: -2.2426 },
    { city: 'Birmingham', state: '', country: 'UK', lat: 52.4862, lng: -1.8904 },
    { city: 'Madrid', state: '', country: 'Spain', lat: 40.4168, lng: -3.7038 },
    { city: 'Barcelona', state: '', country: 'Spain', lat: 41.3851, lng: 2.1734 },
    { city: 'Paris', state: '', country: 'France', lat: 48.8566, lng: 2.3522 },
    { city: 'Berlin', state: '', country: 'Germany', lat: 52.5200, lng: 13.4050 },
    { city: 'Munich', state: '', country: 'Germany', lat: 48.1351, lng: 11.5820 },
    { city: 'Sydney', state: 'NSW', country: 'Australia', lat: -33.8688, lng: 151.2093 },
    { city: 'Melbourne', state: 'VIC', country: 'Australia', lat: -37.8136, lng: 144.9631 },
    { city: 'Toronto', state: 'ON', country: 'Canada', lat: 43.6532, lng: -79.3832 },
    { city: 'Vancouver', state: 'BC', country: 'Canada', lat: 49.2827, lng: -123.1207 },
  ];

  const streets = ['Main St', 'Oak Ave', 'Park Rd', 'Elm St', 'Maple Dr', 'Cedar Ln', 'Pine St', 'Washington Ave', 'Lincoln Rd', 'Jefferson St'];

  for (let i = 0; i < count; i++) {
    const sport = SPORTS[Math.floor(Math.random() * SPORTS.length)];
    const city = cities[Math.floor(Math.random() * cities.length)];
    const street = streets[Math.floor(Math.random() * streets.length)];
    const streetNum = Math.floor(Math.random() * 999) + 1;

    const surfaces = COURT_SURFACES[sport.type] || ['hard'];
    const surface = surfaces[Math.floor(Math.random() * surfaces.length)];
    const courtTypes = ['indoor', 'outdoor', 'covered'];
    const courtType = courtTypes[Math.floor(Math.random() * courtTypes.length)];

    const numAmenities = Math.floor(Math.random() * 8) + 3;
    const shuffledAmenities = [...AMENITIES].sort(() => 0.5 - Math.random());
    const amenities = shuffledAmenities.slice(0, numAmenities);

    const hourlyRate = Math.floor(Math.random() * 80) + 15;
    const isVerified = Math.random() > 0.7;

    const openingHours: Record<string, { open: string; close: string; isClosed: boolean }> = {
      monday: { open: '06:00', close: '22:00', isClosed: false },
      tuesday: { open: '06:00', close: '22:00', isClosed: false },
      wednesday: { open: '06:00', close: '22:00', isClosed: false },
      thursday: { open: '06:00', close: '22:00', isClosed: false },
      friday: { open: '06:00', close: '22:00', isClosed: false },
      saturday: { open: '08:00', close: '20:00', isClosed: false },
      sunday: { open: '08:00', close: '20:00', isClosed: false },
    };

    // Add some variation to opening hours
    Object.keys(openingHours).forEach(day => {
      if (Math.random() > 0.9) {
        openingHours[day] = { open: '00:00', close: '00:00', isClosed: true };
      }
    });

    const lat = city.lat + (Math.random() - 0.5) * 0.1;
    const lng = city.lng + (Math.random() - 0.5) * 0.1;

    courts.push({
      id: uuidv4(),
      name: `${sport.name} Court ${i + 1}`,
      description: `Professional ${sport.name.toLowerCase()} court in ${city.city}. ${surface.charAt(0).toUpperCase() + surface.slice(1)} surface, ${courtType} facility. Well-maintained with ${amenities.length} amenities available.`,
      sportType: sport.type,
      courtType,
      surface,
      address: {
        street: `${streetNum} ${street}`,
        city: city.city,
        state: city.state,
        postalCode: String(Math.floor(10000 + Math.random() * 90000)),
        country: city.country,
      },
      coordinates: { lat, lng },
      amenities,
      hourlyRate: Math.floor(hourlyRate / 5) * 5,
      currency: 'USD',
      openingHours,
      contactPhone: `+1-${Math.floor(200 + Math.random() * 800)}-${Math.floor(200 + Math.random() * 800)}-${Math.floor(1000 + Math.random() * 9000)}`,
      contactEmail: `court${i + 1}@example.com`,
      website: `https://court${i + 1}.example.com`,
      ownerId: MOCK_OWNER_ID,
      isVerified,
      averageRating: Math.round((3.5 + Math.random() * 1.5) * 10) / 10,
      reviewCount: Math.floor(Math.random() * 50),
      createdAt: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  return courts;
}

/**
 * Removes ONLY the throwaway mock data: courts owned by the seed owner, the
 * throwaway reviewer accounts, and everything hanging off them (images,
 * bookings, reviews, favorites). Courts created by real users, sports, and the
 * fixed seed accounts are left untouched.
 */
const REVIEW_COMMENTS = [
  'Great surface and well lit. Booking took seconds.',
  'Clean changing rooms and plenty of parking outside.',
  'Perfect for our weekly league. Staff were friendly.',
  'Court was in excellent condition and the slots were easy to book.',
  'Good location, but the courts get busy on weekends.',
  'Nice facility overall. Would book again.',
  'Well maintained and the lights are bright enough for evening games.',
  'Solid court, fair price for the area.',
  'Easy to access and the equipment rental was a good value.',
  'Quiet during weekday evenings, which is exactly what we needed.',
];

const MOCK_USER_COUNT = 8;

function generateMockUsers(count = MOCK_USER_COUNT) {
  const firstNames = ['Alex', 'Jordan', 'Sam', 'Riley', 'Casey', 'Morgan', 'Taylor', 'Jamie'];
  const lastNames = ['Rivera', 'Chen', 'Patel', 'Novak', 'Okafor', 'Silva', 'Kim', 'Haddad'];
  const sports = ['tennis', 'basketball', 'volleyball', 'padel', 'badminton'];

  return Array.from({ length: count }, (_, i) => ({
    id: `mock-user-${i + 1}`,
    email: `player${i + 1}@example.com`,
    name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
    preferredSports: [sports[i % sports.length]],
  }));
}

function dateOffset(days: number): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function timestampOffset(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Generates throwaway bookings, reviews, and favorites so the demo data is
 * internally consistent: advertised ratings match real review rows, and the
 * seeded regular user has completed bookings (which is what the review
 * endpoint requires) plus upcoming bookings and favorites.
 */
function generateActivity(courts: GeneratedCourt[], mockUsers: { id: string }[]) {
  const bookings: any[] = [];
  const reviews: any[] = [];
  const favorites: any[] = [];

  const insertBooking = (court: GeneratedCourt, userId: string, date: string, status: string, paymentStatus: string) => {
    const startHour = 8 + Math.floor(Math.random() * 10);
    const startTime = `${String(startHour).padStart(2, '0')}:00`;
    const endTime = `${String(startHour + 1).padStart(2, '0')}:00`;
    const createdAt = timestampOffset(Math.floor((Date.now() - new Date(`${date}T00:00:00`).getTime()) / 86400000) - 2);

    const booking = {
      id: uuidv4(),
      courtId: court.id,
      userId,
      date,
      startTime,
      endTime,
      totalPrice: court.hourlyRate,
      currency: court.currency,
      status,
      paymentStatus,
      paymentMethod: paymentStatus === 'paid' ? 'card' : null,
      createdAt,
      updatedAt: createdAt,
    };
    bookings.push(booking);
    return booking;
  };

  for (const court of courts) {
    const reviewCount = Math.floor(Math.random() * 5); // 0-4 reviews per court

    for (let i = 0; i < reviewCount; i++) {
      const user = mockUsers[Math.floor(Math.random() * mockUsers.length)];
      const rating = Math.min(5, Math.max(3, Math.round(3.5 + Math.random() * 1.5)));
      const daysAgo = 1 + Math.floor(Math.random() * 120);
      const date = dateOffset(-daysAgo);

      insertBooking(court, user.id, date, 'completed', 'paid');

      reviews.push({
        id: uuidv4(),
        courtId: court.id,
        userId: user.id,
        rating,
        comment: REVIEW_COMMENTS[Math.floor(Math.random() * REVIEW_COMMENTS.length)],
        createdAt: timestampOffset(-daysAgo),
        updatedAt: timestampOffset(-daysAgo),
      });
    }
  }

  // The demo regular user: completed bookings (so the review flow is usable),
  // a couple of upcoming bookings, and some favorites.
  const demoUserId = 'seed-user';
  const demoCourts = courts.slice(0, 12);
  demoCourts.forEach((court, index) => {
    if (index < 5) {
      const date = dateOffset(-3 - index);
      insertBooking(court, demoUserId, date, 'completed', 'paid');
    } else if (index < 8) {
      insertBooking(court, demoUserId, dateOffset(2 + index), 'confirmed', 'paid');
    }
    if (index < 6) {
      favorites.push({
        id: uuidv4(),
        userId: demoUserId,
        courtId: court.id,
        createdAt: timestampOffset(-index),
      });
    }
  });

  return { bookings, reviews, favorites };
}

/**
 * Removes ONLY the throwaway mock data: courts owned by the seed owner, the
 * throwaway reviewer accounts, and everything hanging off them (images,
 * bookings, reviews, favorites). Courts created by real users, sports, and the
 * fixed seed accounts are left untouched.
 */
export function clearMockData(): number {
  const mockCourtIds = (db.prepare('SELECT id FROM courts WHERE owner_id = ?').all(MOCK_OWNER_ID) as { id: string }[]).map(r => r.id);

  const tx = db.transaction(() => {
    if (mockCourtIds.length > 0) {
      const placeholders = mockCourtIds.map(() => '?').join(', ');
      db.prepare(`DELETE FROM reviews WHERE court_id IN (${placeholders})`).run(...mockCourtIds);
      db.prepare(`DELETE FROM bookings WHERE court_id IN (${placeholders})`).run(...mockCourtIds);
      db.prepare(`DELETE FROM favorites WHERE court_id IN (${placeholders})`).run(...mockCourtIds);
      db.prepare(`DELETE FROM court_images WHERE court_id IN (${placeholders})`).run(...mockCourtIds);
      db.prepare(`DELETE FROM courts WHERE id IN (${placeholders})`).run(...mockCourtIds);
    }

    // Throwaway reviewer accounts (fixed seed accounts are kept).
    db.prepare(`DELETE FROM users WHERE id LIKE 'mock-user-%'`).run();
  });
  tx();

  return mockCourtIds.length;
}

/**
 * Seeds the throwaway mock courts ("demo junk"). Clears previously generated
 * mock courts first, so re-running never duplicates. Auto-provisions the seed
 * accounts if missing so the owner FK always holds (skip with
 * `ensureAccounts: false` when the caller already seeded them).
 */
export async function seedMock(options: { ensureAccounts?: boolean } = {}): Promise<number> {
  console.log('🏟️ Seeding mock courts (throwaway demo data)...');

  if (options.ensureAccounts !== false) {
    await seedAccounts();
  }

  const removed = clearMockData();
  if (removed > 0) console.log(`   Removed ${removed} old mock courts`);

  const courts = generateCourts();
  const mockUsers = generateMockUsers();
  const { bookings, reviews, favorites } = generateActivity(courts, mockUsers);

  const insertCourt = db.prepare(`
    INSERT INTO courts (id, name, description, sport_type, court_type, surface, address_street, address_city, address_state, address_postal_code, address_country, coordinates_lat, coordinates_lng, amenities, hourly_rate, currency, opening_hours, contact_phone, contact_email, website, owner_id, is_verified, average_rating, review_count, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const passwordHash = await hashPassword(SEED_PASSWORD);
  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, name, role, preferred_sports, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'user', ?, ?, ?)
  `);

  const insertBooking = db.prepare(`
    INSERT INTO bookings (id, court_id, user_id, date, start_time, end_time, total_price, currency, status, payment_status, payment_method, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertReview = db.prepare(`
    INSERT INTO reviews (id, court_id, user_id, rating, comment, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertFavorite = db.prepare(`
    INSERT INTO favorites (id, user_id, court_id, created_at)
    VALUES (?, ?, ?, ?)
  `);

  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    for (const court of courts) {
      insertCourt.run(
        court.id, court.name, court.description, court.sportType, court.courtType, court.surface,
        court.address.street, court.address.city, court.address.state || null, court.address.postalCode, court.address.country,
        court.coordinates.lat, court.coordinates.lng, JSON.stringify(court.amenities),
        court.hourlyRate, court.currency,
        JSON.stringify(court.openingHours), court.contactPhone, court.contactEmail, court.website,
        court.ownerId, court.isVerified ? 1 : 0, 0, 0,
        court.createdAt, court.updatedAt
      );
    }

    for (const user of mockUsers) {
      insertUser.run(user.id, user.email, passwordHash, user.name, JSON.stringify(user.preferredSports), now, now);
    }

    for (const booking of bookings) {
      insertBooking.run(
        booking.id, booking.courtId, booking.userId, booking.date, booking.startTime, booking.endTime,
        booking.totalPrice, booking.currency, booking.status, booking.paymentStatus, booking.paymentMethod,
        booking.createdAt, booking.updatedAt
      );
    }

    for (const review of reviews) {
      insertReview.run(review.id, review.courtId, review.userId, review.rating, review.comment, review.createdAt, review.updatedAt);
    }

    for (const favorite of favorites) {
      insertFavorite.run(favorite.id, favorite.userId, favorite.courtId, favorite.createdAt);
    }
  });
  tx();

  // Keep the advertised rating consistent with the reviews that actually exist.
  db.prepare(`
    UPDATE courts SET
      review_count = (SELECT COUNT(*) FROM reviews r WHERE r.court_id = courts.id),
      average_rating = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.court_id = courts.id), 0)
    WHERE owner_id = ?
  `).run(MOCK_OWNER_ID);

  console.log(`   Courts:   ${courts.length}`);
  console.log(`   Users:    ${mockUsers.length} (throwaway reviewers)`);
  console.log(`   Bookings: ${bookings.length}`);
  console.log(`   Reviews:  ${reviews.length}`);
  console.log(`   Favorites:${favorites.length}`);
  return courts.length;
}

if (isDirectRun(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--clear')) {
    const removed = clearMockData();
    console.log(`✅ Cleared ${removed} mock courts (sports, accounts, and user-created courts untouched)`);
  } else {
    seedMock().then(() => {
      console.log('✅ Mock data seeded');
    });
  }
}
