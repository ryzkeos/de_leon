import { route } from '../lib/router.js';
import { send_json, read_json } from '../lib/http.js';
import { bad_request } from '../lib/api_error.js';
import { add_pick, list_picks, remove_pick } from '../services/pick_service.js';

route('GET', '/api/picks', ({ res, user }) => {
  send_json(res, 200, { picks: list_picks(user.id) });
});

route('POST', '/api/picks', async ({ req, res, user }) => {
  const body = await read_json(req);
  const player_id = Number(body.player_id);
  if (!Number.isInteger(player_id) || player_id < 1) throw bad_request('Pick a player from the tree.');
  send_json(res, 201, { pick: add_pick(user.id, player_id) });
});

route('DELETE', '/api/picks/:player_id', ({ res, user, params }) => {
  const player_id = Number(params.player_id);
  if (!Number.isInteger(player_id) || player_id < 1) throw bad_request('Pick a player from the tree.');
  remove_pick(user.id, player_id);
  send_json(res, 200, { ok: true });
});
