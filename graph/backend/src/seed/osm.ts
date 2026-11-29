import { clearOsmData, importOsmFolder, listOsmFiles } from '../osm/importer.js';
import { config } from '../config.js';
import { isDirectRun } from './run-direct.js';

/**
 * Imports every .json file in the osm folder (Overpass / raw OSM JSON) into the road network tables.
 *   npm run seed:osm          -> rebuild the network from all files in graph/osm
 *   npm run seed:osm:clear    -> remove the imported network
 */
export function seedOsm(): void {
  if (listOsmFiles().length === 0) {
    console.log(`No .json files found in ${config.osmDir}`);
    console.log('Put your OSM JSON export there, then run npm run seed:osm again.');
    return;
  }
  const summary = importOsmFolder();
  console.log('OSM import completed');
  console.log(`   Files:     ${summary.files.join(', ')}`);
  console.log(`   Nodes:     ${summary.nodes}`);
  console.log(`   Segments:  ${summary.segments}`);
  console.log(`   Places:    ${summary.places} (pitches and sports centres, offered to admins when placing courts)`);
  if (summary.skippedWays > 0) console.log(`   Skipped:   ${summary.skippedWays} ways that are not routable`);
}

if (isDirectRun(import.meta.url)) {
  try {
    if (process.argv.includes('--clear')) {
      clearOsmData();
      console.log('OSM data cleared');
    } else {
      seedOsm();
    }
  } catch (error) {
    console.error(`OSM import failed: ${(error as Error).message}`);
    process.exit(1);
  }
}
