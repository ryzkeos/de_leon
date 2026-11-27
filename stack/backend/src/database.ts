import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { database_file } from './paths.js';

const migrations: string[] = [
  `
  CREATE TABLE sports (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE teams (
    id TEXT PRIMARY KEY,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
    name TEXT NOT NULL COLLATE NOCASE,
    city TEXT NOT NULL DEFAULT '',
    venue TEXT NOT NULL DEFAULT '',
    founded_year INTEGER,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    UNIQUE (sport_id, name)
  );
  CREATE TABLE players (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    position TEXT NOT NULL DEFAULT '',
    jersey_number INTEGER,
    birth_date TEXT NOT NULL DEFAULT '',
    nationality TEXT NOT NULL DEFAULT '',
    height_cm INTEGER,
    weight_kg INTEGER,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE matches (
    id TEXT PRIMARY KEY,
    sport_id TEXT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
    home_team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    away_team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    played_on TEXT NOT NULL,
    venue TEXT NOT NULL DEFAULT '',
    home_score INTEGER,
    away_score INTEGER,
    status TEXT NOT NULL CHECK (status IN ('scheduled', 'final')),
    CHECK (home_team_id <> away_team_id)
  );
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_teams_sport ON teams(sport_id);
  CREATE INDEX idx_players_team ON players(team_id);
  CREATE INDEX idx_matches_sport ON matches(sport_id);
  CREATE INDEX idx_matches_home ON matches(home_team_id);
  CREATE INDEX idx_matches_away ON matches(away_team_id);
  `,
];

mkdirSync(path.dirname(database_file), { recursive: true });

export const db = new DatabaseSync(database_file);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
db.exec('PRAGMA busy_timeout = 5000');
db.function('ulower', { deterministic: true }, (value) => (value === null ? null : String(value).toLowerCase()));

export type Params = SQLInputValue[];

export function transaction<T>(work: () => T): T {
  db.exec('BEGIN');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function run_migrations(): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let version = row.user_version; version < migrations.length; version += 1) {
    transaction(() => {
      db.exec(migrations[version]!);
      db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

run_migrations();

export function close_database(): void {
  db.close();
}
