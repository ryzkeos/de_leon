import fs from 'node:fs';
import { config } from '../config.js';

if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to wipe the database in production. Add --force to do it anyway.');
  process.exit(1);
}

for (const suffix of ['', '-wal', '-shm']) {
  fs.rmSync(`${config.db_path}${suffix}`, { force: true });
}
fs.rmSync(config.uploads_dir, { recursive: true, force: true });

console.log('Everything was wiped: the database and the uploaded photos.');
console.log('Stop the server before running this. Run npm run seed to create the admin again.');
