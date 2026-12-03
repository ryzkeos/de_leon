import { db, transaction } from '../db.js';
import { bad_request, conflict, not_found } from '../lib/api_error.js';
import { clean_text } from '../lib/validate.js';
import { LEVELS } from '../seed/tree_data.js';
import { get_node, tree_stats } from './tree_service.js';

const MAX_SLOTS = 50;
const HEADLINE_SIZE = 3;

function whole_number(value, min, max) {
  const raw = clean_text(String(value ?? ''), 10);
  if (!/^\d+$/.test(raw)) return null;
  const number = Number(raw);
  return number >= min && number <= max ? number : null;
}

function read_details(kind, body, fields) {
  const details = { value: null, unit: null, slots: null, meta: null };
  if (kind === 'role') {
    details.slots = whole_number(body.slots, 1, MAX_SLOTS);
    if (details.slots === null) fields.slots = `Enter a number from 1 to ${MAX_SLOTS}.`;
  }
  if (kind === 'stat') {
    details.value = clean_text(body.value, 20);
    details.unit = clean_text(body.unit, 10);
    if (!details.value) fields.value = 'Enter the value.';
    if (!details.unit) fields.unit = 'Enter a short label.';
  }
  if (kind === 'player') {
    const school = clean_text(body.school, 80);
    const year_level = whole_number(body.year_level, 1, 6);
    if (!school) fields.school = 'Enter the school.';
    if (year_level === null) fields.year_level = 'Enter a year from 1 to 6.';
    details.meta = { school, year_level, headline: [] };
  }
  return details;
}

function refresh_headline(player_id) {
  const row = db.prepare('SELECT meta FROM nodes WHERE id = ?').get(player_id);
  const meta = row.meta ? JSON.parse(row.meta) : {};
  meta.headline = db
    .prepare('SELECT unit AS short, value FROM nodes WHERE parent_id = ? ORDER BY position, id LIMIT ?')
    .all(player_id, HEADLINE_SIZE)
    .map((stat) => ({ short: stat.short, value: stat.value }));
  db.prepare('UPDATE nodes SET meta = ? WHERE id = ?').run(JSON.stringify(meta), player_id);
}

export function add_event_node(body) {
  const level = LEVELS[0];
  const fields = {};
  const name = clean_text(body.name, 60);
  const meta = { venue: clean_text(body.venue, 80), dates: clean_text(body.dates, 60), host: clean_text(body.host, 80) };
  if (!name) fields.name = 'Enter a name.';
  if (!meta.venue) fields.venue = 'Enter the venue.';
  if (!meta.dates) fields.dates = 'Enter the dates.';
  if (!meta.host) fields.host = 'Enter the host.';
  if (Object.keys(fields).length > 0) throw bad_request('Check the highlighted fields.', fields);

  const duplicate = db.prepare('SELECT id FROM nodes WHERE parent_id IS NULL AND lower(name) = lower(?)').get(name);
  if (duplicate) throw conflict('Check the highlighted fields.', { name: 'This name is already used here.' });

  const { next } = db.prepare('SELECT COALESCE(MAX(position) + 1, 0) AS next FROM nodes WHERE parent_id IS NULL').get();
  const result = db
    .prepare('INSERT INTO nodes (parent_id, kind, name, depth, position, meta) VALUES (NULL, ?, ?, ?, ?, ?)')
    .run(level.kind, name, level.depth, next, JSON.stringify(meta));

  return { node: get_node(Number(result.lastInsertRowid)), parent: null, stats: tree_stats() };
}

export function add_child_node(parent_id, body) {
  const parent = get_node(parent_id);
  if (!parent) throw not_found();
  const level = LEVELS.find((item) => item.depth === parent.depth + 1);
  if (!level) throw bad_request('Nothing can be added below this level.');

  const fields = {};
  const name = clean_text(body.name, 60);
  if (!name) fields.name = 'Enter a name.';
  const details = read_details(level.kind, body, fields);
  if (Object.keys(fields).length > 0) throw bad_request('Check the highlighted fields.', fields);

  const duplicate = db.prepare('SELECT id FROM nodes WHERE parent_id = ? AND lower(name) = lower(?)').get(parent_id, name);
  if (duplicate) throw conflict('Check the highlighted fields.', { name: 'This name is already used here.' });

  const id = transaction(() => {
    const { next } = db.prepare('SELECT COALESCE(MAX(position) + 1, 0) AS next FROM nodes WHERE parent_id = ?').get(parent_id);
    const result = db
      .prepare('INSERT INTO nodes (parent_id, kind, name, depth, position, value, unit, slots, meta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(parent_id, level.kind, name, level.depth, next, details.value, details.unit, details.slots, details.meta ? JSON.stringify(details.meta) : null);
    if (level.kind === 'stat') refresh_headline(parent_id);
    return Number(result.lastInsertRowid);
  });

  return { node: get_node(id), parent: get_node(parent_id), stats: tree_stats() };
}
