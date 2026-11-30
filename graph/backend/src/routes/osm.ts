import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../db/connection.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validation.js';
import { listOsmFiles, pendingOsmFiles } from '../osm/importer.js';
import { buildSteps } from '../osm/instructions.js';
import { haversineM } from '../osm/geo.js';
import { getRoadGraph, reachTargets, shortestPath, snapToRoad, WALK_SPEED_MS, type Mode } from '../osm/roadGraph.js';

const router = Router();

const MAX_SNAP_M = 1000;
const lat = z.coerce.number().min(-90).max(90);
const lng = z.coerce.number().min(-180).max(180);
const mode = z.enum(['walk', 'drive']).default('walk');
const optimize = z.enum(['distance', 'time']).default('distance');

function notReady(res: Response) {
  return res.status(503).json({
    code: 'OSM_NOT_READY',
    message: 'No map data has been imported yet. Put OSM JSON files in the osm folder and run npm run seed:info.',
  });
}

function courtSummary(row: any, images: Map<string, string>) {
  return {
    id: row.id,
    name: row.name,
    sportType: row.sport_type,
    courtType: row.court_type,
    surface: row.surface,
    hourlyRate: row.hourly_rate,
    currency: row.currency,
    address: {
      street: row.address_street,
      city: row.address_city,
      state: row.address_state,
      postalCode: row.address_postal_code,
      country: row.address_country,
    },
    coordinates: { lat: row.coordinates_lat, lng: row.coordinates_lng },
    images: images.has(row.id) ? [images.get(row.id)!] : [],
    isVerified: Boolean(row.is_verified),
    averageRating: row.average_rating,
    reviewCount: row.review_count,
  };
}

function primaryImages(): Map<string, string> {
  const rows = db.prepare('SELECT court_id, url FROM court_images WHERE is_primary = 1').all() as { court_id: string; url: string }[];
  return new Map(rows.map(row => [row.court_id, row.url]));
}

const offRoadSeconds = (meters: number) => meters / WALK_SPEED_MS;

router.get('/status', (_req: Request, res: Response) => {
  const graph = getRoadGraph();
  const sources = db.prepare('SELECT file, imported_at FROM osm_sources ORDER BY file').all() as { file: string; imported_at: string }[];
  const places = (db.prepare('SELECT COUNT(*) AS total FROM osm_places').get() as { total: number }).total;
  res.json({
    ready: Boolean(graph),
    nodes: graph?.nodes ?? 0,
    segments: graph?.segments ?? 0,
    places,
    bbox: graph?.bbox ?? null,
    modes: graph
      ? { walk: { edges: graph.modes.walk.edgeCount }, drive: { edges: graph.modes.drive.edgeCount } }
      : null,
    files: sources.map(source => ({ file: source.file, importedAt: source.imported_at })),
    pendingFiles: pendingOsmFiles(),
    folderFiles: listOsmFiles(),
  });
});

const snapSchema = z.object({ lat, lng, mode });

router.get('/snap', validateQuery(snapSchema), (req: Request, res: Response) => {
  const graph = getRoadGraph();
  if (!graph) return notReady(res);
  const q = req.query as unknown as z.infer<typeof snapSchema>;
  const snap = snapToRoad(graph, q.mode, q.lat, q.lng, MAX_SNAP_M);
  if (!snap) return res.json({ covered: false });
  res.json({
    covered: true,
    snap: { lat: snap.lat, lng: snap.lng, distanceM: Math.round(snap.distanceM), streetName: snap.streetName },
  });
});

const routeSchema = z
  .object({
    fromLat: lat,
    fromLng: lng,
    toLat: lat.optional(),
    toLng: lng.optional(),
    courtId: z.string().optional(),
    mode,
    optimize,
  })
  .refine(value => value.courtId || (value.toLat !== undefined && value.toLng !== undefined), {
    message: 'Provide courtId or toLat and toLng',
  });

router.get('/route', validateQuery(routeSchema), (req: Request, res: Response) => {
  const graph = getRoadGraph();
  if (!graph) return notReady(res);
  const q = req.query as unknown as z.infer<typeof routeSchema>;

  let destination = { lat: q.toLat ?? 0, lng: q.toLng ?? 0, name: 'your destination' };
  if (q.courtId) {
    const court = db.prepare('SELECT name, coordinates_lat, coordinates_lng FROM courts WHERE id = ?').get(q.courtId) as
      | { name: string; coordinates_lat: number; coordinates_lng: number }
      | undefined;
    if (!court) return res.status(404).json({ code: 'COURT_NOT_FOUND', message: 'Court not found' });
    if (!court.coordinates_lat && !court.coordinates_lng) {
      return res.status(422).json({ code: 'COURT_HAS_NO_LOCATION', message: 'This court has no map location yet' });
    }
    destination = { lat: court.coordinates_lat, lng: court.coordinates_lng, name: court.name };
  }

  const start = snapToRoad(graph, q.mode, q.fromLat, q.fromLng, MAX_SNAP_M);
  if (!start) return res.status(422).json({ code: 'OUT_OF_COVERAGE', message: 'Your start point is too far from any mapped road or path' });
  const end = snapToRoad(graph, q.mode, destination.lat, destination.lng, MAX_SNAP_M);
  if (!end) return res.status(422).json({ code: 'OUT_OF_COVERAGE', message: 'The destination is too far from any mapped road or path' });

  const path = shortestPath(graph, q.mode, q.optimize, start.node, end.node);
  if (!path) return res.status(404).json({ code: 'NO_ROUTE', message: `No ${q.mode === 'walk' ? 'walking' : 'driving'} route connects these two points` });

  const startOffset = start.distanceM;
  const endOffset = end.distanceM;
  const steps = buildSteps(graph, q.mode, path.nodes, path.edges, destination.name);
  const geometry = path.nodes.map(node => [graph.lat[node], graph.lng[node]] as [number, number]);

  res.json({
    mode: q.mode,
    optimize: q.optimize,
    distanceM: Math.round(path.distanceM + startOffset + endOffset),
    durationS: Math.round(path.durationS + offRoadSeconds(startOffset + endOffset)),
    roadDistanceM: Math.round(path.distanceM),
    straightM: Math.round(haversineM(q.fromLat, q.fromLng, destination.lat, destination.lng)),
    start: { lat: q.fromLat, lng: q.fromLng, snapLat: start.lat, snapLng: start.lng, offsetM: Math.round(startOffset) },
    end: { lat: destination.lat, lng: destination.lng, snapLat: end.lat, snapLng: end.lng, offsetM: Math.round(endOffset), name: destination.name },
    geometry,
    steps,
  });
});

const nearbySchema = z.object({
  lat,
  lng,
  mode,
  optimize,
  sportType: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(30).default(10),
  maxKm: z.coerce.number().min(0.5).max(100).default(15),
});

router.get('/nearby-courts', validateQuery(nearbySchema), (req: Request, res: Response) => {
  const graph = getRoadGraph();
  if (!graph) return notReady(res);
  const q = req.query as unknown as z.infer<typeof nearbySchema>;

  const origin = snapToRoad(graph, q.mode, q.lat, q.lng, MAX_SNAP_M);
  if (!origin) return res.status(422).json({ code: 'OUT_OF_COVERAGE', message: 'Your start point is too far from any mapped road or path' });

  const rows = (
    q.sportType
      ? db.prepare('SELECT * FROM courts WHERE sport_type = ? AND NOT (coordinates_lat = 0 AND coordinates_lng = 0)').all(q.sportType)
      : db.prepare('SELECT * FROM courts WHERE NOT (coordinates_lat = 0 AND coordinates_lng = 0)').all()
  ) as any[];

  const candidates = rows
    .map(row => ({ row, straightM: haversineM(q.lat, q.lng, row.coordinates_lat, row.coordinates_lng) }))
    .filter(item => item.straightM <= q.maxKm * 1000)
    .map(item => ({ ...item, snap: snapToRoad(graph, q.mode, item.row.coordinates_lat, item.row.coordinates_lng, MAX_SNAP_M) }));

  const targets = new Set<number>();
  for (const item of candidates) if (item.snap) targets.add(item.snap.node);
  const limit = q.optimize === 'distance' ? q.maxKm * 1000 * 3 : (q.maxKm * 1000 * 3) / (q.mode === 'walk' ? WALK_SPEED_MS : 6);
  const reached = reachTargets(graph, q.mode, q.optimize, origin.node, targets, limit);

  const images = primaryImages();
  const data = candidates
    .flatMap(item => {
      const hit = item.snap ? reached.get(item.snap.node) : undefined;
      if (!item.snap || !hit) return [];
      const offset = origin.distanceM + item.snap.distanceM;
      return [
        {
          ...courtSummary(item.row, images),
          distanceM: Math.round(hit.distanceM + offset),
          durationS: Math.round(hit.durationS + offRoadSeconds(offset)),
          straightM: Math.round(item.straightM),
        },
      ];
    })
    .sort((a, b) => (q.optimize === 'distance' ? a.distanceM - b.distanceM : a.durationS - b.durationS))
    .slice(0, q.limit);

  res.json({
    mode: q.mode,
    optimize: q.optimize,
    origin: { lat: q.lat, lng: q.lng, snapLat: origin.lat, snapLng: origin.lng, offsetM: Math.round(origin.distanceM) },
    data,
    considered: candidates.length,
    unreachable: candidates.length - reached.size,
  });
});

router.get('/candidates', authMiddleware, requireRole('court_owner', 'admin'), (_req: Request, res: Response) => {
  const places = db.prepare('SELECT osm_type, osm_id, name, sport, lat, lng FROM osm_places LIMIT 2000').all() as {
    osm_type: string; osm_id: number; name: string | null; sport: string | null; lat: number; lng: number;
  }[];
  const courts = db.prepare('SELECT coordinates_lat AS lat, coordinates_lng AS lng FROM courts WHERE NOT (coordinates_lat = 0 AND coordinates_lng = 0)').all() as { lat: number; lng: number }[];
  res.json({
    data: places.map(place => ({
      osmType: place.osm_type,
      osmId: place.osm_id,
      name: place.name,
      sportType: place.sport,
      lat: place.lat,
      lng: place.lng,
      listed: courts.some(court => haversineM(court.lat, court.lng, place.lat, place.lng) < 40),
    })),
  });
});

export default router;
