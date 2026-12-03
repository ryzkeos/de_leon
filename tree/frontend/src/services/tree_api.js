import { api } from './api.js';

export const fetch_root = () => api('GET', '/api/tree/root');
export const fetch_children = (id) => api('GET', `/api/tree/nodes/${id}/children`).then((data) => data.children);
export const fetch_details = (id) => api('GET', `/api/tree/nodes/${id}`);
export const create_event = (body) => api('POST', '/api/tree/events', { body });
export const create_child = (id, body) => api('POST', `/api/tree/nodes/${id}/children`, { body });
export const fetch_path = (id) => api('GET', `/api/tree/nodes/${id}/path`).then((data) => data.path);
export const search_tree = (term, signal) =>
  api('GET', `/api/tree/search?q=${encodeURIComponent(term)}`, { signal }).then((data) => data.results);
