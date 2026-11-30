import { db } from '../db/connection.js';
import { SPORTS } from './sports-data.js';

/**
 * Seeds SYSTEM data: the sports catalog.
 * Idempotent (INSERT OR IGNORE) — safe to run at any time, never touches
 * courts, bookings, reviews, favorites, or user accounts.
 */
export function seedSystem(options: { quiet?: boolean } = {}): number {

  const insertSport = db.prepare(`
    INSERT OR IGNORE INTO sports (type, name, description, rules, equipment, court_dimensions_length, court_dimensions_width, court_dimensions_unit, players_per_team, popular_countries, olympic_since, governing_body, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const sport of SPORTS) {
      insertSport.run(
        sport.type,
        sport.name,
        sport.description,
        sport.rules,
        JSON.stringify(sport.equipment),
        sport.courtDimensions.length,
        sport.courtDimensions.width,
        sport.courtDimensions.unit,
        sport.playersPerTeam,
        JSON.stringify(sport.popularCountries),
        sport.olympicSince || null,
        sport.governingBody,
        new Date().toISOString()
      );
    }
  });
  tx();

  return SPORTS.length;
}
