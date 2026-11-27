import { send_json } from '../http_utils.js';
import { get_player_or_404, get_sport_or_404, get_team_or_404 } from '../lookup.js';
import {
  list_matches_in_sport,
  list_matches_of_team,
  list_players_of_team,
  list_sports,
  list_teams_in_sport,
  standings_for_sport,
} from '../queries.js';
import type { Router } from '../router.js';

export function register_public_routes(router: Router): void {
  router.add('GET', '/api/health', async ({ res }) => {
    send_json(res, 200, { status: 'ok' });
  });

  router.add('GET', '/api/sports', async ({ res }) => {
    send_json(res, 200, list_sports());
  });

  router.add('GET', '/api/sports/:id', async ({ res, params }) => {
    const sport = get_sport_or_404(params.id!);
    send_json(res, 200, {
      sport,
      teams: list_teams_in_sport(sport.id),
      standings: standings_for_sport(sport.id),
      matches: list_matches_in_sport(sport.id, 10),
    });
  });

  router.add('GET', '/api/teams/:id', async ({ res, params }) => {
    const team = get_team_or_404(params.id!);
    const sport = get_sport_or_404(team.sport_id);
    send_json(res, 200, {
      team,
      sport,
      teams: list_teams_in_sport(sport.id),
      players: list_players_of_team(team.id),
      matches: list_matches_of_team(team.id),
    });
  });

  router.add('GET', '/api/players/:id', async ({ res, params }) => {
    const player = get_player_or_404(params.id!);
    const team = get_team_or_404(player.team_id);
    const sport = get_sport_or_404(team.sport_id);
    send_json(res, 200, { player, team, sport, teams: list_teams_in_sport(sport.id), teammates: list_players_of_team(team.id).filter((item) => item.id !== player.id) });
  });
}
