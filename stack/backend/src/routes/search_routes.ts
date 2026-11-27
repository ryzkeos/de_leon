import { HttpError, send_json } from '../http_utils.js';
import { get_sport, search_all } from '../queries.js';
import type { Router } from '../router.js';

const max_query_length = 100;
const max_results_per_type = 20;
const search_types = ['sports', 'teams', 'players'];

export function register_search_routes(router: Router): void {
  router.add('GET', '/api/search', async ({ req, res }) => {
    const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
    const query = (params.get('q') ?? '').trim().toLowerCase();
    if (query.length < 2) throw new HttpError(400, 'search text must be at least 2 characters');
    if (query.length > max_query_length) throw new HttpError(400, `search text must be at most ${max_query_length} characters`);

    const type = params.get('type');
    if (type && !search_types.includes(type)) throw new HttpError(400, 'type must be sports, teams or players');
    const sport_id = params.get('sport_id');
    if (sport_id && !get_sport(sport_id)) throw new HttpError(404, 'sport not found');

    send_json(res, 200, { query, ...search_all({ query, type, sport_id, limit: max_results_per_type }) });
  });
}
