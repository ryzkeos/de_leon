import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

export async function hash_password(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verify_password(password, stored) {
  const [scheme, salt_text, key_text] = String(stored).split('$');
  if (scheme !== 'scrypt' || !salt_text || !key_text) return false;
  const expected = Buffer.from(key_text, 'base64');
  const actual = await scrypt(password, Buffer.from(salt_text, 'base64'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}
