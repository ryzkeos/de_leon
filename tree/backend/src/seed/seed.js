import { config } from '../config.js';
import { seed_admin } from './seed_runner.js';

const created = await seed_admin();
console.log(
  created
    ? `Admin created: John Ruenz, ${config.seed_admin_email}`
    : `The admin ${config.seed_admin_email} already exists, nothing was changed.`
);
if (created) console.log(`Sign in with the password ${config.seed_admin_password}`);
