import { Router, Request, Response } from 'express';
import { db } from '../db/connection.js';
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

function mapSportRow(row: any) {
  return {
    type: row.type,
    name: row.name,
    description: row.description,
    rules: row.rules,
    equipment: JSON.parse(row.equipment || '[]'),
    courtDimensions: {
      length: row.court_dimensions_length,
      width: row.court_dimensions_width,
      unit: row.court_dimensions_unit,
    },
    playersPerTeam: row.players_per_team,
    popularCountries: JSON.parse(row.popular_countries || '[]'),
    olympicSince: row.olympic_since,
    governingBody: row.governing_body,
    createdAt: row.created_at,
  };
}

router.get('/', async (req: Request, res: Response) => {
  try {
    const rows = db.prepare('SELECT * FROM sports ORDER BY name').all() as any[];
    const sports = rows.map(mapSportRow);
    res.json(sports);
  } catch (error) {
    console.error('List sports error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to list sports' });
  }
});

router.get('/:type', async (req: Request, res: Response) => {
  try {
    const row = db.prepare('SELECT * FROM sports WHERE type = ?').get(req.params.type) as any;
    if (!row) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Sport not found' });
    }
    res.json(mapSportRow(row));
  } catch (error) {
    console.error('Get sport error:', error);
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Failed to get sport' });
  }
});

export default router;