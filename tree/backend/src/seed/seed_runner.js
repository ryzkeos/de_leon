import { db, transaction } from '../db.js';
import { config } from '../config.js';
import { hash_password } from '../services/password_service.js';
import { create_user, find_user_by_email } from '../services/user_service.js';
import { EVENT, make_generator } from './tree_data.js';

export async function seed_admin() {
  if (find_user_by_email(config.seed_admin_email)) return false;
  const user = create_user({
    email: config.seed_admin_email,
    password_hash: await hash_password(config.seed_admin_password),
    first_name: 'John',
    last_name: 'Ruenz',
    school: 'College of Computing'
  });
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

export async function ensure_seed() {
  await seed_admin();
  seed_tree();
}
