import { config } from '../config.js';
import { db } from '../db.js';
import { seed_admin, seed_tree } from './seed_runner.js';

const admin_created = await seed_admin();
console.log(
  admin_created
    ? `Admin created: ${config.seed_admin_email} (John Ruenz).`
    : 'The admin already exists, nothing was changed.'
);

const total = seed_tree();
if (total === null) {
  console.log('The tree is already loaded. Run npm run seed:reset to start over.');
} else {
  const players = db.prepare("SELECT COUNT(*) AS total FROM nodes WHERE kind = 'player'").get().total;
  console.log(`Tree loaded: ${total} nodes across 7 levels, with ${players} players.`);
}
