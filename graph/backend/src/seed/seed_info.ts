import { config } from '../config.js';
import { seedAdmin } from './admin.js';
import { seedAccounts, SEED_PASSWORD } from './admin.js';
import { seedSystem } from './system.js';
import { countMockCourts, seedMock } from './mock.js';
import { placeMockCourtsOnMap } from './place_on_map.js';
import { importOsmFolder, listOsmFiles, pendingOsmFiles, removedOsmFiles } from '../osm/importer.js';
import { db } from '../db/connection.js';

/**
 * npm run seed:info: everything needed to present the app. Safe to run again.
 *   1. the admin
 *   2. the sports catalog and the demo owner and user
 *   3. the OpenStreetMap files in the osm folder (only when new or changed)
 *   4. the demo courts, bookings and reviews (only when they are not there yet)
 *   5. demo courts moved onto the imported map
 */
async function main(): Promise<void> {
  const admin = await seedAdmin();
  console.log(admin === 'exists' ? `Admin ${config.seedAdmin.email} is ready.` : `Admin ${admin}: ${config.seedAdmin.name}, ${config.seedAdmin.email}`);

  const sports = seedSystem({ quiet: true });
  await seedAccounts();
  console.log(`Sports catalog: ${sports} sports. Demo owner and user are ready.`);

  const files = listOsmFiles();
  const imported = (db.prepare('SELECT COUNT(*) AS total FROM osm_sources').get() as { total: number }).total;
  if (files.length === 0) {
    console.log(`Map data: no .json files in ${config.osmDir}, skipped. Add OSM JSON there and run npm run seed:info again.`);
    if (imported > 0) console.log('Map data from files you removed is still in the database. npm run seed:reset clears it.');
  } else if (imported > 0 && pendingOsmFiles().length === 0 && removedOsmFiles().length === 0) {
    console.log(`Map data: already imported (${files.length} file${files.length === 1 ? '' : 's'}), nothing changed.`);
  } else {
    const summary = importOsmFolder(message => console.log(`Map data: ${message}`));
    console.log(`Map data imported: ${summary.nodes} nodes, ${summary.segments} road segments, ${summary.places} sports places.`);
  }

  if (countMockCourts() > 0) {
    console.log('Demo courts are already loaded, nothing added. Run npm run seed:reset first to start clean.');
  } else {
    await seedMock({ ensureAccounts: false });
  }

  const placed = placeMockCourtsOnMap();
  if (placed && placed.moved > 0) {
    console.log(`Map: moved ${placed.moved} of ${placed.total} demo courts onto the imported map (${placed.onPitches} on real pitches).`);
  } else if (placed) {
    console.log(`Map: all ${placed.total} demo courts are already on the imported map.`);
  }

  console.log('');
  console.log('Logins');
  console.log(`  admin  ${config.seedAdmin.email} / ${config.seedAdmin.password}`);
  console.log(`  owner  owner@courtfinder.com / ${SEED_PASSWORD}`);
  console.log(`  user   user@courtfinder.com / ${SEED_PASSWORD}`);
}

main().catch(error => {
  console.error(`Seed failed: ${(error as Error).message}`);
  process.exit(1);
});
