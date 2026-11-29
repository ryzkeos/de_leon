import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

const PUBLIC_DIR = path.join(config.frontend_dir, 'public');
const SRC_DIR = path.join(config.frontend_dir, 'src');

function inside(base, target) {
  const relative = path.relative(base, target);
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function resolve_file(pathname) {
  const clean = path.normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
  const candidates = [];
  if (clean.startsWith('src' + path.sep)) candidates.push([SRC_DIR, path.join(config.frontend_dir, clean)]);
  candidates.push([PUBLIC_DIR, path.join(PUBLIC_DIR, clean)]);
  for (const [base, target] of candidates) {
    if (inside(base, target) && fs.existsSync(target) && fs.statSync(target).isFile()) return target;
  }
  return null;
}

export function serve_static(req, res, pathname) {
  let file;
  try {
    file = resolve_file(pathname);
  } catch {
    file = null;
  }
  if (!file) {
    if (path.extname(pathname)) return false;
    file = path.join(config.frontend_dir, 'index.html');
  }
  const bytes = fs.readFileSync(file);
  res.writeHead(200, {
    'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
    'content-length': bytes.length,
    'cache-control': 'no-cache'
  });
  res.end(req.method === 'HEAD' ? undefined : bytes);
  return true;
}
