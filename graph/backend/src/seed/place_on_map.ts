import { db } from '../db/connection.js';
import { config } from '../config.js';
import { getRoadGraph, snapToRoad } from '../osm/roadGraph.js';
import { haversineM } from '../osm/geo.js';
import { MOCK_OWNER_ID } from './mock.js';

const COVERED_WITHIN_M = 1000;

/** Small seeded random generator, so the demo layout is the same on every machine. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PlacementSummary {
  total: number;
  moved: number;
  onPitches: number;
}

/**
 * Moves demo courts that lie outside the imported map onto it, so the finder has something to show.
 * Courts go on real pitches and sports centres from the OSM data first (matching the sport when
 * possible), then on random spots along the roads. Courts already on the map are left alone, so
 * running it again changes nothing.
 */
export function placeMockCourtsOnMap(): PlacementSummary | null {
  const graph = getRoadGraph();
  if (!graph) return null;

  const courts = db
    .prepare('SELECT id, sport_type AS sport, coordinates_lat AS lat, coordinates_lng AS lng FROM courts WHERE owner_id = ? ORDER BY id')
    .all(MOCK_OWNER_ID) as { id: string; sport: string; lat: number; lng: number }[];

  const stranded = courts.filter(court => !snapToRoad(graph, 'walk', court.lat, court.lng, COVERED_WITHIN_M));
  const summary: PlacementSummary = { total: courts.length, moved: 0, onPitches: 0 };
  if (stranded.length === 0) return summary;

  const taken = courts.filter(court => !stranded.includes(court));
  const places = (db.prepare('SELECT lat, lng, sport FROM osm_places ORDER BY id').all() as { lat: number; lng: number; sport: string | null }[]).filter(
    place => !taken.some(court => haversineM(court.lat, court.lng, place.lat, place.lng) < 15),
  );

  const walk = graph.modes.walk;
  const nodes: number[] = [];
  for (let node = 0; node < graph.lat.length; node += 1) if (walk.usable[node]) nodes.push(node);
  if (nodes.length === 0) return summary;

  const random = mulberry32(2026);
  const update = db.prepare(
    'UPDATE courts SET coordinates_lat = ?, coordinates_lng = ?, address_city = ?, address_state = ?, address_country = ?, updated_at = ? WHERE id = ?',
  );
  const now = new Date().toISOString();
  const { city, state, country } = config.seedRegion;

  db.transaction(() => {
    for (const court of stranded) {
      let index = places.findIndex(place => place.sport === court.sport);
      if (index < 0) index = places.findIndex(place => place.sport === null);
      let lat: number;
      let lng: number;
      if (index >= 0) {
        [{ lat, lng }] = places.splice(index, 1);
        summary.onPitches += 1;
      } else {
        const node = nodes[Math.floor(random() * nodes.length)];
        lat = graph.lat[node] + (random() - 0.5) * 0.0003;
        lng = graph.lng[node] + (random() - 0.5) * 0.0003;
      }
      update.run(Number(lat.toFixed(6)), Number(lng.toFixed(6)), city, state, country, now, court.id);
      summary.moved += 1;
    }
  })();

  return summary;
}
