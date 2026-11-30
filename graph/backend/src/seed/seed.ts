import { config } from '../config.js';
import { seedAdmin } from './admin.js';

/** npm run seed: creates the admin only. Safe to run again. */
const result = await seedAdmin().catch(error => {
  console.error(`Seed failed: ${(error as Error).message}`);
  process.exit(1);
});

if (result === 'exists') {
  console.log(`The admin ${config.seedAdmin.email} already exists, nothing was changed.`);
} else {
  console.log(`Admin ${result}: ${config.seedAdmin.name}, ${config.seedAdmin.email}`);
  console.log(`Sign in with the password ${config.seedAdmin.password}`);
}
