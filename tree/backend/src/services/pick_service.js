import { db } from '../db.js';
import { bad_request, conflict, not_found } from '../lib/api_error.js';

const PICK_SELECT = `
  SELECT p.id AS player_id, p.name AS name, p.meta AS meta,
         r.id AS role_id, r.name AS role, r.slots AS slots,
         d.name AS division, s.id AS sport_id, s.name AS sport, k.created_at AS picked_at
  FROM picks k
  JOIN nodes p ON p.id = k.player_id
  JOIN nodes r ON r.id = p.parent_id
  JOIN nodes d ON d.id = r.parent_id
  JOIN nodes s ON s.id = d.parent_id`;

function shape_pick(row) {
  const meta = row.meta ? JSON.parse(row.meta) : {};
  return {
    player_id: row.player_id,
    name: row.name,
    role_id: row.role_id,
    role: row.role,
    slots: row.slots,
    division: row.division,
    sport_id: row.sport_id,
    sport: row.sport,
    school: meta.school || '',
    headline: meta.headline || [],
    picked_at: row.picked_at
  };
}

export function list_picks(user_id) {
  return db
    .prepare(`${PICK_SELECT} WHERE k.user_id = ? ORDER BY s.name, d.position, r.position, p.position`)
    .all(user_id)
    .map(shape_pick);
}

export function add_pick(user_id, player_id) {
  const player = db.prepare('SELECT id, kind, parent_id FROM nodes WHERE id = ?').get(player_id);
  if (!player) throw not_found('We could not find that player.');
  if (player.kind !== 'player') throw bad_request('Only players can join the delegation.');

  const role = db.prepare('SELECT id, name, slots FROM nodes WHERE id = ?').get(player.parent_id);
  const used = db
    .prepare('SELECT COUNT(*) AS total FROM picks k JOIN nodes p ON p.id = k.player_id WHERE k.user_id = ? AND p.parent_id = ?')
    .get(user_id, role.id).total;

  const existing = db.prepare('SELECT id FROM picks WHERE user_id = ? AND player_id = ?').get(user_id, player_id);
  if (existing) throw conflict('This player is already in your delegation.');
  if (role.slots !== null && used >= role.slots) {
    throw conflict(`${role.name} is full with ${used} of ${role.slots} slots. Remove a player first.`);
  }

  db.prepare('INSERT INTO picks (user_id, player_id, created_at) VALUES (?, ?, ?)').run(user_id, player_id, new Date().toISOString());
  return list_picks(user_id).find((pick) => pick.player_id === player_id);
}

export function remove_pick(user_id, player_id) {
  const result = db.prepare('DELETE FROM picks WHERE user_id = ? AND player_id = ?').run(user_id, player_id);
  if (result.changes === 0) throw not_found('That player is not in your delegation.');
}
