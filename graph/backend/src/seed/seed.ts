import { db } from '../db/connection.js';
import { seedSystem } from './system.js';
import { seedAccounts, SEED_USER_IDS } from './admin.js';
import { seedMock } from './mock.js';

/**
 * Full seed orchestrator.
 *
 * The individual pieces live in their own scripts and can be run standalone:
 *   npm run seed          -> this file: system data + seed accounts + mock courts
 *   npm run seed:system   -> sports catalog only
 *   npm run seed:admin    -> admin/owner/user accounts only
 *   npm run seed:mock     -> throwaway mock courts only (clears old mock first)
 *   npm run seed:mock:clear -> remove mock courts only
 *   npm run seed:reset    -> wipe everything seeded, then full seed
 */

/**
 * Full wipe of all seeded data. Keeps real registered users (anything that is
 * not one of the fixed seed accounts) but removes all courts and everything
 * hanging off them, plus the sports catalog.
 */
function wipeAllSeededData(): void {
  console.log('🗑️  Resetting database (all seeded data)...');

  const seedPlaceholders = SEED_USER_IDS.map(() => '?').join(', ');

  const tx = db.transaction(() => {
    db.exec('DELETE FROM reviews');
    db.exec('DELETE FROM bookings');
    db.exec('DELETE FROM favorites');
    db.exec('DELETE FROM court_images');
    db.exec('DELETE FROM courts');
    db.exec('DELETE FROM sports');
    db.prepare(`DELETE FROM users WHERE id NOT IN (${seedPlaceholders})`).run(...SEED_USER_IDS);
  });
  tx();

  console.log('✅ Database reset');
}

export async function runFullSeed(options: { reset?: boolean } = {}): Promise<void> {
  if (options.reset) {
    wipeAllSeededData();
  }

  const sports = seedSystem();
  const accounts = await seedAccounts();
  const courts = await seedMock({ ensureAccounts: false });

  console.log('✅ Seed completed successfully!');
  console.log(`   Sports:   ${sports}`);
  console.log(`   Accounts: ${accounts} (admin@courtfinder.com / owner@courtfinder.com / user@courtfinder.com)`);
  console.log(`   Courts:   ${courts} (mock)`);
}

const args = process.argv.slice(2);
runFullSeed({ reset: args.includes('--reset') }).catch(err => {
  console.error(err);
  process.exit(1);
});
