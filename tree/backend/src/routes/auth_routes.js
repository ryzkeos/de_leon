import { route } from '../lib/router.js';
import { send_json, read_json, parse_cookies, cookie_header, client_ip } from '../lib/http.js';
import { bad_request, ApiError } from '../lib/api_error.js';
import { clean_text, password_error, EMAIL_PATTERN } from '../lib/validate.js';
import { hash_password, verify_password } from '../services/password_service.js';
import {
  SESSION_COOKIE,
  create_session,
  create_user,
  destroy_session,
  find_user_by_email,
  public_user,
  user_for_token
} from '../services/user_service.js';
import { clear_failures, is_blocked, record_failure } from '../services/login_throttle.js';
import { config } from '../config.js';

const MAX_AGE = config.session_days * 86400;

function start_session(req, res, user, status) {
  const token = create_session(user.id);
  send_json(res, status, { user: public_user(user) }, { 'set-cookie': cookie_header(req, SESSION_COOKIE, token, MAX_AGE) });
}

route(
  'POST',
  '/api/auth/register',
  async ({ req, res }) => {
    const body = await read_json(req);
    const first_name = clean_text(body.first_name, 60);
    const last_name = clean_text(body.last_name, 60);
    const email = clean_text(body.email, 254).toLowerCase();
    const fields = {};
    if (!first_name) fields.first_name = 'Enter your first name.';
    if (!last_name) fields.last_name = 'Enter your last name.';
    if (!EMAIL_PATTERN.test(email)) fields.email = 'Enter a valid email address.';
    const weak = password_error(body.password);
    if (weak) fields.password = weak;
    if (Object.keys(fields).length > 0) throw bad_request('Check the highlighted fields.', fields);
    if (find_user_by_email(email)) throw new ApiError(409, 'conflict', 'Check the highlighted fields.', { email: 'This email is already registered.' });

    const user = create_user({ email, password_hash: await hash_password(body.password), first_name, last_name });
    start_session(req, res, user, 201);
  },
  { auth: false }
);

route(
  'POST',
  '/api/auth/login',
  async ({ req, res }) => {
    const body = await read_json(req);
    const email = clean_text(body.email, 254).toLowerCase();
    const key = `${client_ip(req)}|${email}`;
    if (is_blocked(key)) throw new ApiError(429, 'rate_limited', 'Too many attempts. Wait a few minutes and try again.');

    const user = email ? find_user_by_email(email) : null;
    const valid = user && typeof body.password === 'string' && (await verify_password(body.password, user.password_hash));
    if (!valid) {
      record_failure(key);
      throw new ApiError(401, 'invalid_login', 'The email or password is not correct.');
    }
    clear_failures(key);
    start_session(req, res, user, 200);
  },
  { auth: false }
);

route('POST', '/api/auth/logout', ({ req, res }) => {
  destroy_session(parse_cookies(req.headers.cookie)[SESSION_COOKIE]);
  send_json(res, 200, { ok: true }, { 'set-cookie': cookie_header(req, SESSION_COOKIE, '', 0) });
}, { auth: false });

route('GET', '/api/auth/me', ({ req, res }) => {
  const user = user_for_token(parse_cookies(req.headers.cookie)[SESSION_COOKIE]);
  send_json(res, 200, { user: public_user(user) });
}, { auth: false });
