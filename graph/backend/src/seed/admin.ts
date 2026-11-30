import { db } from '../db/connection.js';
import { config } from '../config.js';
import { hashPassword } from '../utils/password.js';

export const SEED_PASSWORD = 'password123';
export const ADMIN_ID = 'seed-admin';
const LEGACY_ADMIN_EMAIL = 'admin@courtfinder.com';

export interface SeedAccount {
  id: string;
  email: string;
  name: string;
  role: 'court_owner' | 'user';
  preferredSports: string[];
}

/** Demo accounts used by seed:info. The admin is separate, see seedAdmin. */
export const SEED_ACCOUNTS: SeedAccount[] = [
  { id: 'seed-owner', email: 'owner@courtfinder.com', name: 'Court Owner', role: 'court_owner', preferredSports: ['tennis', 'padel'] },
  { id: 'seed-user', email: 'user@courtfinder.com', name: 'Test User', role: 'user', preferredSports: ['basketball', 'volleyball'] },
];

export type AdminResult = 'created' | 'exists' | 'migrated';

/**
 * Creates the admin (default admin@local.com, admin777, John Ruenz).
 * Safe to run again: an existing admin is left as it is, so a changed password is kept.
 * The old default admin (admin@courtfinder.com) is moved to the new credentials once.
 */
export async function seedAdmin(): Promise<AdminResult> {
  const { email, password, name } = config.seedAdmin;
  const existing = db.prepare('SELECT id, email FROM users WHERE id = ?').get(ADMIN_ID) as { id: string; email: string } | undefined;

  if (existing) {
    if (existing.email !== LEGACY_ADMIN_EMAIL || email === LEGACY_ADMIN_EMAIL) return 'exists';
    const taken = db.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').get(email, ADMIN_ID);
    if (taken) throw new Error(`${email} already belongs to another account`);
    db.prepare("UPDATE users SET email = ?, name = ?, password_hash = ?, role = 'admin', updated_at = ? WHERE id = ?").run(
      email, name, await hashPassword(password), new Date().toISOString(), ADMIN_ID,
    );
    return 'migrated';
  }

  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw new Error(`${email} already belongs to another account. Set SEED_ADMIN_EMAIL to a different address.`);
  }
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO users (id, email, password_hash, name, role, preferred_sports, created_at, updated_at) VALUES (?, ?, ?, ?, 'admin', '[]', ?, ?)",
  ).run(ADMIN_ID, email, await hashPassword(password), name, now, now);
  return 'created';
}

/** The demo owner and user. Idempotent: existing rows are never touched. */
export async function seedAccounts(): Promise<number> {
  const passwordHash = await hashPassword(SEED_PASSWORD);
  const now = new Date().toISOString();
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, email, password_hash, name, role, preferred_sports, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  db.transaction(() => {
    for (const account of SEED_ACCOUNTS) {
      insertUser.run(account.id, account.email, passwordHash, account.name, account.role, JSON.stringify(account.preferredSports), now, now);
    }
  })();
  return SEED_ACCOUNTS.length;
}
