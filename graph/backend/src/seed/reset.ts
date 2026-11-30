import * as fs from 'fs';
import * as path from 'path';
import { config } from '../config.js';

/** npm run seed:reset: deletes the database, the imported map data and the uploaded images. */
if (config.nodeEnv === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to wipe the database in production. Add --force to do it anyway.');
  process.exit(1);
}

const dbFile = path.resolve(process.cwd(), config.dbPath);
for (const suffix of ['', '-wal', '-shm']) fs.rmSync(`${dbFile}${suffix}`, { force: true });
fs.rmSync(path.resolve(process.cwd(), config.uploadDir), { recursive: true, force: true });

console.log('Everything was wiped: the database, the map data and the uploaded images.');
console.log('Stop the backend before running this. Run npm run seed or npm run seed:info to start again.');
