import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..');

function load_env_file() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return {};
  const values = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match) values[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
  return values;
}

const file_env = load_env_file();
const read = (key, fallback) => process.env[key] || file_env[key] || fallback;

export const config = {
  port: Number(read('PORT', '4024')),
  host: '0.0.0.0',
  db_path: read('DATABASE_PATH', path.join(ROOT, 'backend', 'data', 'sports_delegation.sqlite')),
  uploads_dir: read('UPLOADS_PATH', path.join(ROOT, 'backend', 'data', 'uploads')),
  frontend_dir: path.join(ROOT, 'frontend'),
  seed_admin_email: read('SEED_ADMIN_EMAIL', 'admin@local.com').toLowerCase(),
  seed_admin_password: read('SEED_ADMIN_PASSWORD', 'admin777'),
  session_days: 7,
  avatar_max_bytes: 2 * 1024 * 1024
};
