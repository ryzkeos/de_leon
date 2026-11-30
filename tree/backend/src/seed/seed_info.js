import { config } from '../config.js';
import { db } from '../db.js';
import { seed_admin, seed_demo_picks, seed_tree } from './seed_runner.js';

const admin_created = await seed_admin();
console.log(admin_created ? `Admin created: John Ruenz, ${config.seed_admin_email}` : `Admin ${config.seed_admin_email} is ready.`);

const total = seed_tree();
if (total === null) {
  console.log('The tree is already loaded, nothing was added. Run npm run seed:reset first to start clean.');
} else {
  const players = db.prepare("SELECT COUNT(*) AS total FROM nodes WHERE kind = 'player'").get().total;
  console.log(`Tree loaded: ${total} nodes across 7 levels, with ${players} players.`);
}

const picks = seed_demo_picks();
if (picks) console.log(`Delegation ready: ${picks} players picked for the admin.`);
console.log(`Sign in with ${config.seed_admin_email} and the password ${config.seed_admin_password}`);
