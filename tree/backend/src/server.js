import http from 'node:http';
import { config } from './config.js';
import './db.js';
import { ApiError, forbidden } from './lib/api_error.js';
import { parse_cookies, send_json } from './lib/http.js';
import { find_route } from './lib/router.js';
import { serve_static } from './lib/static_files.js';
import './routes/auth_routes.js';
import './routes/tree_routes.js';
import './routes/pick_routes.js';
import './routes/profile_routes.js';
import { SESSION_COOKIE, purge_expired_sessions, user_for_token } from './services/user_service.js';
import { ensure_seed } from './seed/seed_runner.js';

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'x-frame-options': 'DENY',
  'content-security-policy':
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
};

function apply_cors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return;
  res.setHeader('access-control-allow-origin', origin);
  res.setHeader('access-control-allow-credentials', 'true');
  res.setHeader('access-control-allow-headers', 'content-type, x-file-name, x-requested-with');
  res.setHeader('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('vary', 'Origin');
}

async function handle(req, res) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  apply_cors(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url, 'http://localhost');
  const is_api = url.pathname.startsWith('/api/') || url.pathname.startsWith('/media/');

  if (!is_api) {
    if ((req.method === 'GET' || req.method === 'HEAD') && serve_static(req, res, url.pathname)) return;
    throw new ApiError(404, 'not_found', 'We could not find that page.');
  }

  if (url.pathname === '/api/health') return send_json(res, 200, { ok: true });

  const { entry, params, path_matched } = find_route(req.method, url.pathname);
  if (!entry) {
    throw path_matched
      ? new ApiError(405, 'method_not_allowed', 'That action is not supported.')
      : new ApiError(404, 'not_found', 'We could not find that item.');
  }

  let user = null;
  if (entry.auth) {
    user = user_for_token(parse_cookies(req.headers.cookie)[SESSION_COOKIE]);
    if (!user) throw new ApiError(401, 'unauthorized', 'Log in to continue.');
    if (entry.admin && !user.is_admin) throw forbidden();
  }
  await entry.handler({ req, res, url, params, user });
}

const server = http.createServer(async (req, res) => {
  try {
    await handle(req, res);
  } catch (error) {
    if (res.headersSent) return res.end();
    if (error instanceof ApiError) {
      return send_json(res, error.status, { error: { code: error.code, message: error.message, fields: error.fields } });
    }
    console.error('Request failed:', req.method, req.url, error?.message);
    send_json(res, 500, { error: { code: 'server_error', message: 'Something went wrong. Try again.' } });
  }
});

await ensure_seed();
purge_expired_sessions();
server.listen(config.port, config.host, () => {
  console.log(`Sports Delegation is running on http://localhost:${config.port}`);
});
