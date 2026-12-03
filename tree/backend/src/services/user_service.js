import crypto from 'node:crypto';
import { db } from '../db.js';
import { config } from '../config.js';

export const SESSION_COOKIE = 'sd_session';

const hash_token = (token) => crypto.createHash('sha256').update(token).digest('hex');

export function public_user(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    is_admin: Boolean(row.is_admin),
    first_name: row.first_name,
    last_name: row.last_name,
    school: row.school || '',
    phone: row.phone || '',
    avatar_url: row.avatar_file ? `/media/avatars/${row.avatar_file}` : null,
    avatar_name: row.avatar_name || null,
    avatar_size: row.avatar_size || null,
    created_at: row.created_at,
    last_login_at: row.last_login_at
  };
}

export const find_user_by_email = (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(email);
export const find_user_by_id = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id);

export function create_user({ email, password_hash, first_name, last_name, school = null }) {
  const result = db
    .prepare('INSERT INTO users (email, password_hash, first_name, last_name, school, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(email, password_hash, first_name, last_name, school, new Date().toISOString());
  return find_user_by_id(Number(result.lastInsertRowid));
}

export function create_session(user_id) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  const expires = new Date(now.getTime() + config.session_days * 86400000);
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    hash_token(token),
    user_id,
    now.toISOString(),
    expires.toISOString()
  );
  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now.toISOString(), user_id);
  return token;
}

export function user_for_token(token) {
  if (!token) return null;
  const row = db
    .prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?')
    .get(hash_token(token), new Date().toISOString());
  return row || null;
}

export function destroy_session(token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash_token(token));
}

export function destroy_other_sessions(user_id, keep_token) {
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?').run(user_id, hash_token(keep_token || ''));
}

export function purge_expired_sessions() {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
}
