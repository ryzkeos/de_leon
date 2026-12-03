import { db, transaction } from '../db.js';
import { config } from '../config.js';
import { hash_password } from '../services/password_service.js';
import { create_user, find_user_by_email } from '../services/user_service.js';
import { EVENT, make_generator } from './tree_data.js';

const grant_admin = (email) => db.prepare('UPDATE users SET is_admin = 1 WHERE email = ?').run(email);

export async function seed_admin() {
  if (find_user_by_email(config.seed_admin_email)) {
    grant_admin(config.seed_admin_email);
    return false;
  }
  const user = create_user({
    email: config.seed_admin_email,
    password_hash: await hash_password(config.seed_admin_password),
    first_name: 'John',
    last_name: 'Ruenz',
    school: 'College of Computing'
  });
  grant_admin(config.seed_admin_email);
  return Boolean(user);
}

export function seed_tree() {
  if (db.prepare('SELECT COUNT(*) AS total FROM nodes').get().total > 0) return null;

  const insert = db.prepare(
    'INSERT INTO nodes (parent_id, kind, name, depth, position, value, unit, slots, meta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const add = (parent_id, kind, name, depth, position, extra = {}) =>
    Number(
      insert.run(
        parent_id,
        kind,
        name,
        depth,
        position,
        extra.value ?? null,
        extra.unit ?? null,
        extra.slots ?? null,
        extra.meta ? JSON.stringify(extra.meta) : null
      ).lastInsertRowid
    );

  const generator = make_generator();
  transaction(() => {
    const root = add(null, 'event', EVENT.name, 1, 0, { meta: EVENT.meta });
    EVENT.types.forEach((type, type_index) => {
      const type_id = add(root, 'type', type.name, 2, type_index);
      type.sports.forEach((sport, sport_index) => {
        const sport_id = add(type_id, 'sport', sport.name, 3, sport_index);
        sport.divisions.forEach((division, division_index) => {
          const division_id = add(sport_id, 'division', division, 4, division_index);
          const used_numbers = new Set();
          sport.roles.forEach((role, role_index) => {
            const role_id = add(division_id, 'role', role.name, 5, role_index, { slots: role.slots });
            const count = role.players ?? sport.players_per_role;
            for (let index = 0; index < count; index += 1) {
              const person = generator.player(sport, division, role, used_numbers);
              const player_id = add(role_id, 'player', person.name, 6, index, { meta: person.meta });
              person.stats.forEach((stat, stat_index) => {
                add(player_id, 'stat', stat.label, 7, stat_index, { value: stat.value, unit: stat.short });
              });
            }
          });
        });
      });
    });
  });
  return db.prepare('SELECT COUNT(*) AS total FROM nodes').get().total;
}

/** Gives the admin a ready delegation to show. Only runs while the admin has no picks. */
export function seed_demo_picks() {
  const admin = find_user_by_email(config.seed_admin_email);
  if (!admin) return null;
  if (db.prepare('SELECT COUNT(*) AS total FROM picks WHERE user_id = ?').get(admin.id).total > 0) return null;

  const sports = db.prepare("SELECT id FROM nodes WHERE kind = 'sport' ORDER BY id LIMIT 2").all();
  const insert = db.prepare('INSERT OR IGNORE INTO picks (user_id, player_id, created_at) VALUES (?, ?, ?)');
  let added = 0;
  transaction(() => {
    sports.forEach((sport, sport_index) => {
      const division = db.prepare("SELECT id FROM nodes WHERE parent_id = ? AND kind = 'division' ORDER BY position LIMIT 1").get(sport.id);
      if (!division) return;
      const roles = db.prepare("SELECT id, slots FROM nodes WHERE parent_id = ? AND kind = 'role' ORDER BY position").all(division.id);
      for (const role of roles) {
        const wanted = sport_index === 0 ? role.slots ?? 1 : 1;
        const players = db.prepare("SELECT id FROM nodes WHERE parent_id = ? AND kind = 'player' ORDER BY position LIMIT ?").all(role.id, wanted);
        for (const player of players) added += Number(insert.run(admin.id, player.id, new Date().toISOString()).changes);
      }
    });
  });
  return added;
}

/** The admin only, enough to sign in. Used by the server on start. */
export async function ensure_seed() {
  await seed_admin();
}
