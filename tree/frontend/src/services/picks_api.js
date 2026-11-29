import { api } from './api.js';

export const fetch_picks = () => api('GET', '/api/picks').then((data) => data.picks);
export const create_pick = (player_id) => api('POST', '/api/picks', { body: { player_id } }).then((data) => data.pick);
export const delete_pick = (player_id) => api('DELETE', `/api/picks/${player_id}`);
