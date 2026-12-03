import { route } from '../lib/router.js';
import { send_json, read_json } from '../lib/http.js';
import { bad_request, not_found } from '../lib/api_error.js';
import { add_child_node, add_event_node } from '../services/node_service.js';
import { get_children, get_node_details, get_path, get_roots, search_nodes, tree_stats } from '../services/tree_service.js';

function node_id(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) throw bad_request('That item id is not valid.');
  return id;
}

route('GET', '/api/tree/root', ({ res }) => {
  const roots = get_roots();
  if (roots.length === 0) throw not_found('The tree is empty. Run the seed to load it.');
  send_json(res, 200, { roots, stats: tree_stats() });
});

route(
  'POST',
  '/api/tree/events',
  async ({ req, res }) => {
    send_json(res, 201, add_event_node(await read_json(req)));
  },
  { admin: true }
);

route('GET', '/api/tree/search', ({ res, url }) => {
  const term = (url.searchParams.get('q') || '').trim().slice(0, 60);
  if (term.length < 2) return send_json(res, 200, { results: [] });
  send_json(res, 200, { results: search_nodes(term) });
});

route('GET', '/api/tree/nodes/:id', ({ res, params }) => {
  const details = get_node_details(node_id(params));
  if (!details) throw not_found();
  send_json(res, 200, details);
});

route('GET', '/api/tree/nodes/:id/children', ({ res, params }) => {
  const id = node_id(params);
  if (!get_node_details(id)) throw not_found();
  send_json(res, 200, { children: get_children(id) });
});

route('GET', '/api/tree/nodes/:id/path', ({ res, params }) => {
  const path = get_path(node_id(params));
  if (path.length === 0) throw not_found();
  send_json(res, 200, { path });
});

route(
  'POST',
  '/api/tree/nodes/:id/children',
  async ({ req, res, params }) => {
    const id = node_id(params);
    send_json(res, 201, add_child_node(id, await read_json(req)));
  },
  { admin: true }
);
