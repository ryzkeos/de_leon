import fs from 'node:fs';
import { route } from '../lib/router.js';
import { send_json, read_json, read_body, parse_cookies } from '../lib/http.js';
import { ApiError, bad_request, not_found } from '../lib/api_error.js';
import { clean_text, password_error } from '../lib/validate.js';
import { db } from '../db.js';
import { config } from '../config.js';
import { hash_password, verify_password } from '../services/password_service.js';
import { SESSION_COOKIE, destroy_other_sessions, find_user_by_id, public_user } from '../services/user_service.js';
import { avatar_content_type, avatar_path, clear_avatar, save_avatar } from '../services/avatar_service.js';

route('PATCH', '/api/profile', async ({ req, res, user }) => {
  const body = await read_json(req);
  const first_name = clean_text(body.first_name, 60);
  const last_name = clean_text(body.last_name, 60);
  const school = clean_text(body.school, 80);
  const phone = clean_text(body.phone, 30);
  const fields = {};
  if (!first_name) fields.first_name = 'Enter your first name.';
  if (!last_name) fields.last_name = 'Enter your last name.';
  if (phone && !/^[0-9+()\-\s]{7,30}$/.test(phone)) fields.phone = 'Use digits, spaces, plus or dashes.';
  if (Object.keys(fields).length > 0) throw bad_request('Check the highlighted fields.', fields);

  db.prepare('UPDATE users SET first_name = ?, last_name = ?, school = ?, phone = ? WHERE id = ?').run(
    first_name,
    last_name,
    school || null,
    phone || null,
    user.id
  );
  send_json(res, 200, { user: public_user(find_user_by_id(user.id)) });
});

route('PUT', '/api/profile/avatar', async ({ req, res, user }) => {
  const bytes = await read_body(req, config.avatar_max_bytes + 1024);
  save_avatar(user, bytes, req.headers['x-file-name']);
  send_json(res, 200, { user: public_user(find_user_by_id(user.id)) });
});

route('DELETE', '/api/profile/avatar', ({ res, user }) => {
  clear_avatar(user);
  send_json(res, 200, { user: public_user(find_user_by_id(user.id)) });
});

route('POST', '/api/profile/password', async ({ req, res, user }) => {
  const body = await read_json(req);
  const fields = {};
  if (typeof body.current_password !== 'string' || !(await verify_password(body.current_password, user.password_hash))) {
    fields.current_password = 'The current password is not correct.';
  }
  const weak = password_error(body.new_password);
  if (weak) fields.new_password = weak;
  if (Object.keys(fields).length > 0) throw new ApiError(400, 'validation', 'Check the highlighted fields.', fields);

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hash_password(body.new_password), user.id);
  destroy_other_sessions(user.id, parse_cookies(req.headers.cookie)[SESSION_COOKIE]);
  send_json(res, 200, { ok: true });
});

route('GET', '/media/avatars/:name', ({ res, params }) => {
  const file = avatar_path(params.name);
  if (!file || !fs.existsSync(file)) throw not_found();
  const bytes = fs.readFileSync(file);
  res.writeHead(200, {
    'content-type': avatar_content_type(params.name),
    'content-length': bytes.length,
    'cache-control': 'private, max-age=3600',
    'x-content-type-options': 'nosniff'
  });
  res.end(bytes);
});
