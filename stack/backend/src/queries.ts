import { db, type Params } from './database.js';
import type { Match, MatchStatus, Player, PublicUser, Sport, Team, User } from './types.js';

function all<T>(sql: string, ...params: Params): T[] {
  return db.prepare(sql).all(...params) as unknown as T[];
}

function one<T>(sql: string, ...params: Params): T | undefined {
  return db.prepare(sql).get(...params) as unknown as T | undefined;
}

function exec(sql: string, ...params: Params): void {
  db.prepare(sql).run(...params);
}

const sport_cols = 'id, name, description, image_url';
const team_cols = 'id, sport_id, name, city, venue, founded_year, description, image_url';
const player_cols = 'id, team_id, name, position, jersey_number, birth_date, nationality, height_cm, weight_kg, description, image_url';
const match_cols = 'id, sport_id, home_team_id, away_team_id, played_on, venue, home_score, away_score, status';

export type SportListItem = Sport & { team_count: number; player_count: number };
export type TeamListItem = Team & { player_count: number };
export type MatchListItem = Match & { home_team_name: string; away_team_name: string; home_team_image: string; away_team_image: string };

export interface StandingRow {
  team_id: string;
  name: string;
  image_url: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  scored: number;
  conceded: number;
  win_pct: number;
}

export function list_sports(): SportListItem[] {
  return all(
    `SELECT s.id, s.name, s.description, s.image_url,
       (SELECT COUNT(*) FROM teams t WHERE t.sport_id = s.id) AS team_count,
       (SELECT COUNT(*) FROM players p JOIN teams t ON t.id = p.team_id WHERE t.sport_id = s.id) AS player_count
     FROM sports s ORDER BY s.name COLLATE NOCASE`,
  );
}

export function get_sport(id: string): Sport | undefined {
  return one(`SELECT ${sport_cols} FROM sports WHERE id = ?`, id);
}

export function find_sport_by_name(name: string): Sport | undefined {
  return one(`SELECT ${sport_cols} FROM sports WHERE name = ?`, name);
}

export function insert_sport(sport: Sport): void {
  exec('INSERT INTO sports (id, name, description, image_url) VALUES (?, ?, ?, ?)', sport.id, sport.name, sport.description, sport.image_url);
}

export function update_sport(id: string, fields: Omit<Sport, 'id'>): void {
  exec('UPDATE sports SET name = ?, description = ?, image_url = ? WHERE id = ?', fields.name, fields.description, fields.image_url, id);
}

export function delete_sport(id: string): void {
  exec('DELETE FROM sports WHERE id = ?', id);
}

export function list_teams_in_sport(sport_id: string): TeamListItem[] {
  return all(
    `SELECT ${team_cols}, (SELECT COUNT(*) FROM players p WHERE p.team_id = teams.id) AS player_count
     FROM teams WHERE sport_id = ? ORDER BY name COLLATE NOCASE`,
    sport_id,
  );
}

export function get_team(id: string): Team | undefined {
  return one(`SELECT ${team_cols} FROM teams WHERE id = ?`, id);
}

export function find_team_by_name(sport_id: string, name: string): Team | undefined {
  return one(`SELECT ${team_cols} FROM teams WHERE sport_id = ? AND name = ?`, sport_id, name);
}

export function insert_team(team: Team): void {
  exec(
    'INSERT INTO teams (id, sport_id, name, city, venue, founded_year, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    team.id,
    team.sport_id,
    team.name,
    team.city,
    team.venue,
    team.founded_year,
    team.description,
    team.image_url,
  );
}

export function update_team(id: string, fields: Omit<Team, 'id'>): void {
  exec(
    'UPDATE teams SET sport_id = ?, name = ?, city = ?, venue = ?, founded_year = ?, description = ?, image_url = ? WHERE id = ?',
    fields.sport_id,
    fields.name,
    fields.city,
    fields.venue,
    fields.founded_year,
    fields.description,
    fields.image_url,
    id,
  );
}

export function delete_team(id: string): void {
  exec('DELETE FROM teams WHERE id = ?', id);
}

export function list_players_of_team(team_id: string): Player[] {
  return all(`SELECT ${player_cols} FROM players WHERE team_id = ? ORDER BY COALESCE(jersey_number, 999), name COLLATE NOCASE`, team_id);
}

export function get_player(id: string): Player | undefined {
  return one(`SELECT ${player_cols} FROM players WHERE id = ?`, id);
}

export function insert_player(player: Player): void {
  exec(
    `INSERT INTO players (${player_cols}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    player.id,
    player.team_id,
    player.name,
    player.position,
    player.jersey_number,
    player.birth_date,
    player.nationality,
    player.height_cm,
    player.weight_kg,
    player.description,
    player.image_url,
  );
}

export function update_player(id: string, fields: Omit<Player, 'id'>): void {
  exec(
    `UPDATE players SET team_id = ?, name = ?, position = ?, jersey_number = ?, birth_date = ?, nationality = ?,
       height_cm = ?, weight_kg = ?, description = ?, image_url = ? WHERE id = ?`,
    fields.team_id,
    fields.name,
    fields.position,
    fields.jersey_number,
    fields.birth_date,
    fields.nationality,
    fields.height_cm,
    fields.weight_kg,
    fields.description,
    fields.image_url,
    id,
  );
}

export function delete_player(id: string): void {
  exec('DELETE FROM players WHERE id = ?', id);
}

const match_select = `SELECT m.id, m.sport_id, m.home_team_id, m.away_team_id, m.played_on, m.venue, m.home_score, m.away_score, m.status,
    h.name AS home_team_name, a.name AS away_team_name, h.image_url AS home_team_image, a.image_url AS away_team_image
  FROM matches m JOIN teams h ON h.id = m.home_team_id JOIN teams a ON a.id = m.away_team_id`;

export function list_matches_of_team(team_id: string): MatchListItem[] {
  return all(`${match_select} WHERE m.home_team_id = ? OR m.away_team_id = ? ORDER BY m.played_on DESC, m.id`, team_id, team_id);
}

export function list_matches_in_sport(sport_id: string, limit: number): MatchListItem[] {
  return all(`${match_select} WHERE m.sport_id = ? ORDER BY m.played_on DESC, m.id LIMIT ?`, sport_id, limit);
}

export function get_match(id: string): Match | undefined {
  return one(`SELECT ${match_cols} FROM matches WHERE id = ?`, id);
}

export function insert_match(match: Match): void {
  exec(
    `INSERT INTO matches (${match_cols}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    match.id,
    match.sport_id,
    match.home_team_id,
    match.away_team_id,
    match.played_on,
    match.venue,
    match.home_score,
    match.away_score,
    match.status,
  );
}

export function update_match(id: string, fields: Omit<Match, 'id' | 'sport_id'>): void {
  exec(
    'UPDATE matches SET home_team_id = ?, away_team_id = ?, played_on = ?, venue = ?, home_score = ?, away_score = ?, status = ? WHERE id = ?',
    fields.home_team_id,
    fields.away_team_id,
    fields.played_on,
    fields.venue,
    fields.home_score,
    fields.away_score,
    fields.status,
    id,
  );
}

export function delete_match(id: string): void {
  exec('DELETE FROM matches WHERE id = ?', id);
}

export function standings_for_sport(sport_id: string): StandingRow[] {
  const teams = all<{ id: string; name: string; image_url: string }>('SELECT id, name, image_url FROM teams WHERE sport_id = ?', sport_id);
  const rows = new Map<string, StandingRow>(
    teams.map((team) => [
      team.id,
      { team_id: team.id, name: team.name, image_url: team.image_url, played: 0, won: 0, drawn: 0, lost: 0, scored: 0, conceded: 0, win_pct: 0 },
    ]),
  );
  const finals = all<{ home_team_id: string; away_team_id: string; home_score: number; away_score: number }>(
    "SELECT home_team_id, away_team_id, home_score, away_score FROM matches WHERE sport_id = ? AND status = 'final' AND home_score IS NOT NULL AND away_score IS NOT NULL",
    sport_id,
  );
  for (const match of finals) {
    const home = rows.get(match.home_team_id);
    const away = rows.get(match.away_team_id);
    if (!home || !away) continue;
    home.played += 1;
    away.played += 1;
    home.scored += match.home_score;
    home.conceded += match.away_score;
    away.scored += match.away_score;
    away.conceded += match.home_score;
    if (match.home_score > match.away_score) {
      home.won += 1;
      away.lost += 1;
    } else if (match.home_score < match.away_score) {
      away.won += 1;
      home.lost += 1;
    } else {
      home.drawn += 1;
      away.drawn += 1;
    }
  }
  const result = [...rows.values()];
  for (const row of result) row.win_pct = row.played === 0 ? 0 : (row.won + row.drawn * 0.5) / row.played;
  return result.sort((a, b) => b.win_pct - a.win_pct || b.won - a.won || a.name.localeCompare(b.name));
}

function like_pattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, '\\$&')}%`;
}

export interface SearchOptions {
  query: string;
  type: string | null;
  sport_id: string | null;
  limit: number;
}

export function search_all(options: SearchOptions) {
  const pattern = like_pattern(options.query.toLowerCase());
  const wants = (type: string) => !options.type || options.type === type;
  const sport = options.sport_id;

  const sports = wants('sports') && !sport
    ? all<Sport>(
        `SELECT ${sport_cols} FROM sports
         WHERE ulower(name) LIKE ? ESCAPE '\\' OR ulower(description) LIKE ? ESCAPE '\\'
         ORDER BY name COLLATE NOCASE LIMIT ?`,
        pattern,
        pattern,
        options.limit,
      )
    : [];

  const teams = wants('teams')
    ? all<Team & { sport_name: string }>(
        `SELECT t.id, t.sport_id, t.name, t.city, t.venue, t.founded_year, t.description, t.image_url, s.name AS sport_name
         FROM teams t JOIN sports s ON s.id = t.sport_id
         WHERE (? IS NULL OR t.sport_id = ?) AND (ulower(t.name) LIKE ? ESCAPE '\\' OR ulower(t.city) LIKE ? ESCAPE '\\')
         ORDER BY t.name COLLATE NOCASE LIMIT ?`,
        sport,
        sport,
        pattern,
        pattern,
        options.limit,
      )
    : [];

  const players = wants('players')
    ? all<{ id: string; name: string; position: string; jersey_number: number | null; image_url: string; team_id: string; team_name: string }>(
        `SELECT p.id, p.name, p.position, p.jersey_number, p.image_url, p.team_id, t.name AS team_name
         FROM players p JOIN teams t ON t.id = p.team_id
         WHERE (? IS NULL OR t.sport_id = ?)
           AND (ulower(p.name) LIKE ? ESCAPE '\\' OR ulower(p.position) LIKE ? ESCAPE '\\' OR ulower(p.nationality) LIKE ? ESCAPE '\\')
         ORDER BY p.name COLLATE NOCASE LIMIT ?`,
        sport,
        sport,
        pattern,
        pattern,
        pattern,
        options.limit,
      )
    : [];

  return { sports, teams, players };
}

export function list_users(): PublicUser[] {
  return all('SELECT id, email, name, avatar_url, role, created_at FROM users ORDER BY created_at, email');
}

export function find_user_by_email(email: string): User | undefined {
  return one('SELECT id, email, name, avatar_url, password_hash, role, created_at FROM users WHERE email = ?', email);
}

export function find_user_by_id(id: string): User | undefined {
  return one('SELECT id, email, name, avatar_url, password_hash, role, created_at FROM users WHERE id = ?', id);
}

export function insert_user(user: User): void {
  exec(
    'INSERT INTO users (id, email, name, avatar_url, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    user.id,
    user.email,
    user.name ?? '',
    user.avatar_url ?? '',
    user.password_hash,
    user.role,
    user.created_at,
  );
}

export function update_user_info(id: string, name: string, email: string): void {
  exec('UPDATE users SET name = ?, email = ? WHERE id = ?', name, email, id);
}

export function set_user_avatar(id: string, avatar_url: string): void {
  exec('UPDATE users SET avatar_url = ? WHERE id = ?', avatar_url, id);
}

export function set_user_password(id: string, password_hash: string): void {
  exec('UPDATE users SET password_hash = ? WHERE id = ?', password_hash, id);
}

export function set_user_role(id: string, role: string): void {
  exec('UPDATE users SET role = ? WHERE id = ?', role, id);
}

export function delete_user(id: string): void {
  exec('DELETE FROM users WHERE id = ?', id);
}

export function count_admins(): number {
  return one<{ total: number }>("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'")?.total ?? 0;
}

export function count_rows(table: 'sports' | 'teams' | 'players' | 'matches' | 'users'): number {
  return one<{ total: number }>(`SELECT COUNT(*) AS total FROM ${table}`)?.total ?? 0;
}

export function needs_wiki_lookup(id: string): boolean {
  const row = one<{ needs: number }>('SELECT (wiki_checked_at IS NULL) AS needs FROM songs WHERE id = ?', id);
  return Boolean(row?.needs);
}

export function set_song_wikipedia(id: string, description: string, source: string): void {
  exec(
    'UPDATE songs SET description = ?, description_source = ?, description_checked_at = ?, wiki_checked_at = ? WHERE id = ?',
    description,
    source,
    new Date().toISOString(),
    new Date().toISOString(),
    id,
  );
}

export function mark_wiki_checked(id: string): void {
  exec('UPDATE songs SET wiki_checked_at = ? WHERE id = ?', new Date().toISOString(), id);
}

export function needs_youtube_lookup(id: string): boolean {
  const row = one<{ needs: number }>('SELECT (youtube_checked_at IS NULL) AS needs FROM songs WHERE id = ?', id);
  return Boolean(row?.needs);
}

export function set_song_youtube_id(id: string, youtube_id: string | null): void {
  exec('UPDATE songs SET youtube_id = ?, youtube_checked_at = ? WHERE id = ?', youtube_id, new Date().toISOString(), id);
}
