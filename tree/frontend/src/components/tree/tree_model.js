import { fetch_children } from '../../services/tree_api.js';
import { MAX_LEVEL } from '../../shared/constants.js';

export function create_tree_model(on_change = () => {}) {
  const nodes = new Map();
  const open = new Set();
  const root_ids = [];

  function add_node(raw) {
    const existing = nodes.get(raw.id);
    if (existing) return Object.assign(existing, raw);
    const node = { ...raw, children: null, loading: false, failed: false, promise: null };
    nodes.set(raw.id, node);
    return node;
  }

  function load_children(id) {
    const node = nodes.get(id);
    if (node.children || node.child_count === 0) return Promise.resolve();
    if (node.promise) return node.promise;
    node.loading = true;
    node.failed = false;
    on_change();
    node.promise = fetch_children(id)
      .then((list) => {
        node.children = list.map((child) => add_node(child).id);
        node.loading = false;
      })
      .catch((error) => {
        node.loading = false;
        node.failed = true;
        throw error;
      })
      .finally(() => {
        node.promise = null;
        on_change();
      });
    return node.promise;
  }

  async function refresh_children(id) {
    const list = await fetch_children(id);
    const node = nodes.get(id);
    node.children = list.map((child) => add_node(child).id);
    node.child_count = list.length;
    node.failed = false;
  }

  function close(id) {
    open.delete(id);
    const node = nodes.get(id);
    node?.children?.forEach(close);
  }

  async function expand(id) {
    const node = nodes.get(id);
    if (!node || node.child_count === 0) return;
    await load_children(id);
    siblings_of(id).forEach((sibling) => {
      if (sibling !== id) close(sibling);
    });
    open.add(id);
    on_change();
  }

  function collapse(id) {
    close(id);
    on_change();
  }

  function collapse_below(id) {
    nodes.get(id)?.children?.forEach(close);
    open.add(id);
    on_change();
  }

  function collapse_all(keep_id) {
    open.clear();
    if (keep_id !== undefined) open.add(keep_id);
    on_change();
  }

  function add_root(raw) {
    if (!root_ids.includes(raw.id)) root_ids.push(raw.id);
    add_node(raw);
  }

  const get = (id) => nodes.get(id);
  const parent_of = (id) => nodes.get(nodes.get(id)?.parent_id);
  const siblings_of = (id) => (nodes.get(id)?.parent_id === null ? root_ids : parent_of(id)?.children || [id]);

  function path_to(id) {
    const path = [];
    for (let node = nodes.get(id); node; node = nodes.get(node.parent_id)) path.unshift(node);
    return path;
  }

  function layout(metrics) {
    const { w, h, gap_x, gap_y, pad, ruler } = metrics;
    const positions = new Map();
    const order = [];
    const edges = [];
    let rows = 0;
    let deepest = 1;

    function place(id) {
      const node = nodes.get(id);
      order.push(id);
      deepest = Math.max(deepest, node.depth);
      const kids = open.has(id) && node.children ? node.children : [];
      let y;
      if (kids.length === 0) {
        y = rows * (h + gap_y);
        rows += 1;
      } else {
        const ys = kids.map((child) => {
          edges.push([id, child]);
          return place(child);
        });
        y = (ys[0] + ys[ys.length - 1]) / 2;
      }
      positions.set(id, { x: pad + (node.depth - 1) * (w + gap_x), y: pad + ruler + y });
      return y;
    }

    root_ids.forEach(place);
    const width = pad * 2 + MAX_LEVEL * w + (MAX_LEVEL - 1) * gap_x;
    const height = pad * 2 + ruler + Math.max(rows, 1) * h + Math.max(rows - 1, 0) * gap_y;
    return { positions, order, edges, width, height, deepest };
  }

  return {
    get,
    parent_of,
    siblings_of,
    path_to,
    layout,
    load_children,
    refresh_children,
    expand,
    collapse,
    collapse_below,
    collapse_all,
    add_root,
    add_node,
    is_open: (id) => open.has(id),
    get root_ids() {
      return root_ids;
    }
  };
}
