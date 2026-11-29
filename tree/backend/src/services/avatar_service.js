import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { db } from '../db.js';
import { bad_request } from '../lib/api_error.js';

const AVATAR_DIR = path.join(config.uploads_dir, 'avatars');
fs.mkdirSync(AVATAR_DIR, { recursive: true });

export const AVATAR_NAME_PATTERN = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

const CONTENT_TYPES = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

export const avatar_path = (name) => (AVATAR_NAME_PATTERN.test(name) ? path.join(AVATAR_DIR, name) : null);
export const avatar_content_type = (name) => CONTENT_TYPES[path.extname(name)] || 'application/octet-stream';

function sniff_extension(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return '.jpg';
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP') return '.webp';
  return null;
}

export function safe_original_name(raw) {
  let text = '';
  try {
    text = decodeURIComponent(String(raw || ''));
  } catch {
    text = '';
  }
  text = text.replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '').trim();
  return (text || 'photo').slice(0, 120);
}

export function save_avatar(user, bytes, original_name) {
  if (bytes.length === 0) throw bad_request('Choose an image to upload.');
  if (bytes.length > config.avatar_max_bytes) throw bad_request('Choose an image of 2 MB or less.');
  const extension = sniff_extension(bytes);
  if (!extension) throw bad_request('Choose a PNG, JPG or WebP image.');

  const file = `${crypto.randomBytes(16).toString('hex')}${extension}`;
  fs.writeFileSync(path.join(AVATAR_DIR, file), bytes);
  const previous = user.avatar_file;
  db.prepare('UPDATE users SET avatar_file = ?, avatar_name = ?, avatar_size = ? WHERE id = ?').run(
    file,
    safe_original_name(original_name),
    bytes.length,
    user.id
  );
  remove_file(previous);
}

export function clear_avatar(user) {
  const previous = user.avatar_file;
  db.prepare('UPDATE users SET avatar_file = NULL, avatar_name = NULL, avatar_size = NULL WHERE id = ?').run(user.id);
  remove_file(previous);
}

export function clear_all_avatars() {
  for (const name of fs.existsSync(AVATAR_DIR) ? fs.readdirSync(AVATAR_DIR) : []) remove_file(name);
}

function remove_file(name) {
  const target = name ? avatar_path(name) : null;
  if (!target) return;
  try {
    fs.unlinkSync(target);
  } catch {
    return;
  }
}
