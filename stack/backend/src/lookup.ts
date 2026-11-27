import { HttpError } from './http_utils.js';
import { get_match, get_player, get_sport, get_team } from './queries.js';
import type { Match, Player, Sport, Team } from './types.js';

export function get_sport_or_404(id: string): Sport {
  const sport = get_sport(id);
  if (!sport) throw new HttpError(404, 'sport not found');
  return sport;
}

export function get_team_or_404(id: string): Team {
  const team = get_team(id);
  if (!team) throw new HttpError(404, 'team not found');
  return team;
}

export function get_player_or_404(id: string): Player {
  const player = get_player(id);
  if (!player) throw new HttpError(404, 'player not found');
  return player;
}

export function get_match_or_404(id: string): Match {
  const match = get_match(id);
  if (!match) throw new HttpError(404, 'match not found');
  return match;
}
