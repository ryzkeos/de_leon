import { db } from '../db.js';

const COLUMNS = `n.id, n.parent_id, n.kind, n.name, n.depth, n.position, n.value, n.unit, n.slots, n.meta,
  (SELECT COUNT(*) FROM nodes c WHERE c.parent_id = n.id) AS child_count`;

export function shape_node(row) {
  return {
    id: row.id,
    parent_id: row.parent_id,
    kind: row.kind,
    name: row.name,
    depth: row.depth,
    position: row.position,
    value: row.value,
    unit: row.unit,
    slots: row.slots,
    child_count: row.child_count,
    meta: row.meta ? JSON.parse(row.meta) : null
  };
}

export function get_root() {
  const row = db.prepare(`SELECT ${COLUMNS} FROM nodes n WHERE n.parent_id IS NULL ORDER BY n.id LIMIT 1`).get();
  return row ? shape_node(row) : null;
}

export function get_node(id) {
  const row = db.prepare(`SELECT ${COLUMNS} FROM nodes n WHERE n.id = ?`).get(id);
  return row ? shape_node(row) : null;
}

export function get_children(parent_id) {
  return db
    .prepare(`SELECT ${COLUMNS} FROM nodes n WHERE n.parent_id = ? ORDER BY n.position, n.id`)
    .all(parent_id)
    .map(shape_node);
}

export function get_path(id) {
  const rows = db
    .prepare(
      `WITH RECURSIVE up(id, parent_id, kind, name, depth) AS (
         SELECT id, parent_id, kind, name, depth FROM nodes WHERE id = ?
         UNION ALL
         SELECT n.id, n.parent_id, n.kind, n.name, n.depth FROM nodes n JOIN up u ON n.id = u.parent_id
       )
       SELECT id, kind, name, depth FROM up ORDER BY depth`
    )
    .all(id);
  return rows;
}

export function get_node_details(id) {
  const node = get_node(id);
  if (!node) return null;
  const path = get_path(id);
  const sub = db
    .prepare(
      `WITH RECURSIVE sub(id, depth) AS (
         SELECT id, depth FROM nodes WHERE id = ?
         UNION ALL
         SELECT n.id, n.depth FROM nodes n JOIN sub s ON n.parent_id = s.id
       )
       SELECT COUNT(*) AS size, MAX(depth) AS deepest FROM sub`
    )
    .get(id);
  const siblings = node.parent_id
    ? db.prepare('SELECT COUNT(*) AS total FROM nodes WHERE parent_id = ?').get(node.parent_id).total - 1
    : 0;
  return {
    node,
    path,
    siblings,
    subtree_size: sub.size,
    height: sub.deepest - node.depth
  };
}

export function search_nodes(term, limit = 12) {
  const escaped = term.replace(/[\\%_]/g, (char) => `\\${char}`);
  const rows = db
    .prepare(
      `SELECT ${COLUMNS} FROM nodes n
       WHERE n.kind <> 'stat' AND n.name LIKE ? ESCAPE '\\'
       ORDER BY CASE WHEN n.name LIKE ? ESCAPE '\\' THEN 0 ELSE 1 END, n.depth, n.name
       LIMIT ?`
    )
    .all(`%${escaped}%`, `${escaped}%`, limit)
    .map(shape_node);
  return rows.map((node) => ({ node, path: get_path(node.id).slice(0, -1).map((item) => item.name) }));
}

export function tree_stats() {
  const totals = db
    .prepare(
      `SELECT COUNT(*) AS nodes, MAX(depth) AS levels,
              SUM(CASE WHEN kind = 'player' THEN 1 ELSE 0 END) AS players,
              SUM(CASE WHEN kind = 'sport' THEN 1 ELSE 0 END) AS sports
       FROM nodes`
    )
    .get();
  return { nodes: totals.nodes, levels: totals.levels || 0, players: totals.players || 0, sports: totals.sports || 0 };
}
