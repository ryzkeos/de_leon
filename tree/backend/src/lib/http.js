import { ApiError } from './api_error.js';

export function send_json(res, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
    ...headers
  });
  res.end(payload);
}

export async function read_body(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new ApiError(413, 'too_large', 'That file is too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function read_json(req, limit = 64 * 1024) {
  const raw = await read_body(req, limit);
  if (raw.length === 0) return {};
  try {
    const value = JSON.parse(raw.toString('utf8'));
    if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('shape');
    return value;
  } catch {
    throw new ApiError(400, 'validation', 'The request could not be read.');
  }
}

export function parse_cookies(header) {
  const cookies = {};
  for (const part of (header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return cookies;
}

export function is_https(req) {
  return req.headers['x-forwarded-proto'] === 'https' || Boolean(req.socket.encrypted);
}

export function cookie_header(req, name, value, max_age_seconds) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${max_age_seconds}`];
  if (is_https(req)) parts.push('Secure');
  return parts.join('; ');
}

export function client_ip(req) {
  return req.socket.remoteAddress || 'unknown';
}
