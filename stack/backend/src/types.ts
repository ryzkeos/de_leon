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
}

export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export type PublicUser = Omit<User, 'password_hash'>;
