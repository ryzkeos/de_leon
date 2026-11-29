import { db } from '../db/connection.js';
import { hashPassword } from '../utils/password.js';
import { isDirectRun } from './run-direct.js';

export const SEED_PASSWORD = 'password123';

export const SEED_USER_IDS = ['seed-admin', 'seed-owner', 'seed-user'] as const;

export interface SeedAccount {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'court_owner' | 'user';
  preferredSports: string[];
}

/**
 * The fixed seed accounts. Separated from mock data so real deployments can
 * provision the admin account without any mock courts.
 */
export const SEED_ACCOUNTS: SeedAccount[] = [
  {
    id: 'seed-admin',
    email: 'admin@courtfinder.com',
    name: 'Admin User',
    role: 'admin',
    preferredSports: ['tennis', 'basketball'],
  },
  {
    id: 'seed-owner',
    email: 'owner@courtfinder.com',
    name: 'Court Owner',
    role: 'court_owner',
    preferredSports: ['tennis', 'padel'],
  },
  {
    id: 'seed-user',
    email: 'user@courtfinder.com',
    name: 'Test User',
    role: 'user',
    preferredSports: ['basketball', 'volleyball'],
  },
];

/**
 * Seeds the admin/owner/user seed accounts.
 * Idempotent (INSERT OR IGNORE) — never touches existing rows.
 */
export async function seedAccounts(): Promise<number> {
  console.log('👤 Seeding seed accounts (admin / court owner / user)...');

  const passwordHash = await hashPassword(SEED_PASSWORD);
  const now = new Date().toISOString();

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, email, password_hash, name, role, preferred_sports, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const account of SEED_ACCOUNTS) {
      insertUser.run(
        account.id,
        account.email,
        passwordHash,
        account.name,
        account.role,
        JSON.stringify(account.preferredSports),
        now,
        now
      );
    }
  });
  tx();

  console.log(`   Accounts: ${SEED_ACCOUNTS.length} (password: ${SEED_PASSWORD})`);
  return SEED_ACCOUNTS.length;
}

if (isDirectRun(import.meta.url)) {
  seedAccounts().then(() => {
    console.log('✅ Seed accounts ready');
  });
}
