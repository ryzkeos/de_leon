import { randomUUID } from 'node:crypto';
import { HttpError, send_empty, send_json, type Body } from '../http_utils.js';
import { get_match_or_404, get_player_or_404, get_sport_or_404, get_team_or_404 } from '../lookup.js';
import {
  delete_match,
  delete_player,
  delete_sport,
  delete_team,
  find_sport_by_name,
  find_team_by_name,
  get_team,
  insert_match,
  insert_player,
  insert_sport,
  insert_team,
  update_match,
  update_player,
  update_sport,
  update_team,
} from '../queries.js';
import type { Router } from '../router.js';
import type { Match, MatchStatus, Player, Sport, Team } from '../types.js';
import { opt_date, opt_int, opt_text, opt_url, req_date, req_text } from '../validate.js';

const admin = { admin: true };

function parse_sport_fields(body: Body): Omit<Sport, 'id'> {
  return {
    name: req_text(body, 'name', 80),
    description: opt_text(body, 'description', 1000),
    image_url: opt_url(body, 'image_url'),
  };
}

function parse_team_fields(body: Body): Omit<Team, 'id'> {
  const sport = get_sport_or_404(req_text(body, 'sport_id', 64));
  return {
    sport_id: sport.id,
    name: req_text(body, 'name', 120),
    city: opt_text(body, 'city', 120),
    venue: opt_text(body, 'venue', 160),
    founded_year: opt_int(body, 'founded_year', 1800, 3000),
    description: opt_text(body, 'description', 4000),
    image_url: opt_url(body, 'image_url'),
  };
}

function parse_player_fields(body: Body): Omit<Player, 'id'> {
  const team = get_team(req_text(body, 'team_id', 64));
  if (!team) throw new HttpError(400, 'team not found');
  return {
    team_id: team.id,
    name: req_text(body, 'name', 120),
    position: opt_text(body, 'position', 60),
    jersey_number: opt_int(body, 'jersey_number', 0, 999),
    birth_date: opt_date(body, 'birth_date'),
    nationality: opt_text(body, 'nationality', 80),
    height_cm: opt_int(body, 'height_cm', 50, 280),
    weight_kg: opt_int(body, 'weight_kg', 20, 400),
    description: opt_text(body, 'description', 4000),
    image_url: opt_url(body, 'image_url'),
  };
}

function parse_match_fields(body: Body, sport_id: string): Omit<Match, 'id' | 'sport_id'> {
  const home = get_team(req_text(body, 'home_team_id', 64));
  const away = get_team(req_text(body, 'away_team_id', 64));
  if (!home || !away) throw new HttpError(400, 'team not found');
  if (home.id === away.id) throw new HttpError(400, 'a team cannot play against itself');
  if (home.sport_id !== sport_id || away.sport_id !== sport_id) throw new HttpError(400, 'both teams must play this sport');
  const status = body.status === 'final' ? 'final' : body.status === 'scheduled' ? 'scheduled' : null;
  if (!status) throw new HttpError(400, 'status must be scheduled or final');
  const home_score = opt_int(body, 'home_score', 0, 999);
  const away_score = opt_int(body, 'away_score', 0, 999);
  if (status === 'final' && (home_score === null || away_score === null)) throw new HttpError(400, 'a final match needs both scores');
  return {
    home_team_id: home.id,
    away_team_id: away.id,
    played_on: req_date(body, 'played_on'),
    venue: opt_text(body, 'venue', 160),
    home_score: status === 'final' ? home_score : null,
    away_score: status === 'final' ? away_score : null,
    status: status as MatchStatus,
  };
}

export function register_admin_routes(router: Router): void {
  router.add(
    'POST',
    '/api/sports',
    async ({ res, body }) => {
      const fields = parse_sport_fields(body);
      if (find_sport_by_name(fields.name)) throw new HttpError(409, 'a sport with that name already exists');
      const sport: Sport = { id: randomUUID(), ...fields };
      insert_sport(sport);
      send_json(res, 201, sport);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/sports/:id',
    async ({ res, params, body }) => {
      const sport = get_sport_or_404(params.id!);
      const fields = parse_sport_fields(body);
      const existing = find_sport_by_name(fields.name);
      if (existing && existing.id !== sport.id) throw new HttpError(409, 'a sport with that name already exists');
      update_sport(sport.id, fields);
      send_json(res, 200, { ...sport, ...fields });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/sports/:id',
    async ({ res, params }) => {
      delete_sport(get_sport_or_404(params.id!).id);
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/teams',
    async ({ res, body }) => {
      const fields = parse_team_fields(body);
      if (find_team_by_name(fields.sport_id, fields.name)) throw new HttpError(409, 'this sport already has a team with that name');
      const team: Team = { id: randomUUID(), ...fields };
      insert_team(team);
      send_json(res, 201, team);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/teams/:id',
    async ({ res, params, body }) => {
      const team = get_team_or_404(params.id!);
      const fields = parse_team_fields(body);
      const existing = find_team_by_name(fields.sport_id, fields.name);
      if (existing && existing.id !== team.id) throw new HttpError(409, 'this sport already has a team with that name');
      update_team(team.id, fields);
      send_json(res, 200, { ...team, ...fields });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/teams/:id',
    async ({ res, params }) => {
      delete_team(get_team_or_404(params.id!).id);
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/players',
    async ({ res, body }) => {
      const player: Player = { id: randomUUID(), ...parse_player_fields(body) };
      insert_player(player);
      send_json(res, 201, player);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/players/:id',
    async ({ res, params, body }) => {
      const player = get_player_or_404(params.id!);
      const fields = parse_player_fields(body);
      update_player(player.id, fields);
      send_json(res, 200, { ...player, ...fields });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/players/:id',
    async ({ res, params }) => {
      delete_player(get_player_or_404(params.id!).id);
      send_empty(res);
    },
    admin,
  );

  router.add(
    'POST',
    '/api/matches',
    async ({ res, body }) => {
      const sport = get_sport_or_404(req_text(body, 'sport_id', 64));
      const match: Match = { id: randomUUID(), sport_id: sport.id, ...parse_match_fields(body, sport.id) };
      insert_match(match);
      send_json(res, 201, match);
    },
    admin,
  );

  router.add(
    'PUT',
    '/api/matches/:id',
    async ({ res, params, body }) => {
      const match = get_match_or_404(params.id!);
      const fields = parse_match_fields(body, match.sport_id);
      update_match(match.id, fields);
      send_json(res, 200, { ...match, ...fields });
    },
    admin,
  );

  router.add(
    'DELETE',
    '/api/matches/:id',
    async ({ res, params }) => {
      delete_match(get_match_or_404(params.id!).id);
      send_empty(res);
    },
    admin,
  );
}
