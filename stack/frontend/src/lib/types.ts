export interface Sport {
  id: string;
  name: string;
  description: string;
  image_url: string;
}

export interface Team {
  id: string;
  sport_id: string;
  name: string;
  city: string;
  venue: string;
  founded_year: number | null;
  description: string;
  image_url: string;
}

export interface Player {
  id: string;
  team_id: string;
  name: string;
  position: string;
  jersey_number: number | null;
  birth_date: string;
  nationality: string;
  height_cm: number | null;
  weight_kg: number | null;
  description: string;
  image_url: string;
}

export type MatchStatus = 'scheduled' | 'final';

export interface Match {
  id: string;
  sport_id: string;
  home_team_id: string;
  away_team_id: string;
  played_on: string;
  venue: string;
  home_score: number | null;
  away_score: number | null;
  status: MatchStatus;
  home_team_name: string;
  away_team_name: string;
  home_team_image: string;
  away_team_image: string;
}

export type SportListItem = Sport & { team_count: number; player_count: number };
export type TeamListItem = Team & { player_count: number };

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

export interface SportDetail {
  sport: Sport;
  teams: TeamListItem[];
  standings: StandingRow[];
  matches: Match[];
}

export interface TeamDetail {
  team: Team;
  sport: Sport;
  teams: TeamListItem[];
  players: Player[];
  matches: Match[];
}

export interface PlayerDetail {
  player: Player;
  team: Team;
  sport: Sport;
  teams: TeamListItem[];
  teammates: Player[];
}

export interface SearchPlayer {
  id: string;
  name: string;
  position: string;
  jersey_number: number | null;
  image_url: string;
  team_id: string;
  team_name: string;
}

export interface SearchResults {
  query: string;
  sports: Sport[];
  teams: (Team & { sport_name: string })[];
  players: SearchPlayer[];
}

export type SearchType = 'sports' | 'teams' | 'players';

export type UserRole = 'admin' | 'user';

export interface AppUser {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  role: UserRole;
  created_at: string;
}
