import fs from 'node:fs';
import { config } from '../config.js';

for (const suffix of ['', '-wal', '-shm']) {
  fs.rmSync(`${config.db_path}${suffix}`, { force: true });
}
fs.rmSync(config.uploads_dir, { recursive: true, force: true });

console.log('Everything was wiped: the database and the uploaded photos.');
console.log('Run npm run seed to create the admin and the tree again.');
