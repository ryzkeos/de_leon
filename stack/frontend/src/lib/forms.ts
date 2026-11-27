import { parse_whole_number } from './format';
import type { Payload } from './api';
import type { Match, Player, Sport, Team } from './types';

export type FieldType = 'text' | 'textarea' | 'url' | 'number' | 'select' | 'image';

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max_length?: number;
  rows?: number;
  options?: SelectOption[];
}

export type FormValues = Record<string, string>;

export const sport_fields: FieldDef[] = [
  { name: 'name', label: 'Sport Name', type: 'text', required: true, max_length: 80 },
  { name: 'description', label: 'Description', type: 'textarea', max_length: 1000, rows: 4 },
  { name: 'image_url', label: 'Image', type: 'image' },
];

export function sport_initial(sport: Sport | null): FormValues {
  return { name: sport?.name ?? '', description: sport?.description ?? '', image_url: sport?.image_url ?? '' };
}

export function sport_payload(values: FormValues): Payload {
  return { name: values.name, description: values.description, image_url: values.image_url };
}

export const team_fields: FieldDef[] = [
  { name: 'name', label: 'Team Name', type: 'text', required: true, max_length: 120 },
  { name: 'city', label: 'City', type: 'text', max_length: 120 },
  { name: 'venue', label: 'Home Venue', type: 'text', max_length: 160 },
  { name: 'founded_year', label: 'Founded Year', type: 'number', max_length: 4 },
  { name: 'description', label: 'Description', type: 'textarea', max_length: 4000, rows: 5 },
  { name: 'image_url', label: 'Team Logo', type: 'image' },
];

export function team_initial(team: Team | null): FormValues {
  return {
    name: team?.name ?? '',
    city: team?.city ?? '',
    venue: team?.venue ?? '',
    founded_year: team?.founded_year?.toString() ?? '',
    description: team?.description ?? '',
    image_url: team?.image_url ?? '',
  };
}

export function team_payload(values: FormValues, sport_id: string): Payload {
  return {
    sport_id,
    name: values.name,
    city: values.city,
    venue: values.venue,
    founded_year: parse_whole_number(values.founded_year ?? '', 'founded year'),
    description: values.description,
    image_url: values.image_url,
  };
}

export function player_fields(teams: { id: string; name: string }[]): FieldDef[] {
  return [
    { name: 'name', label: 'Player Name', type: 'text', required: true, max_length: 120 },
    { name: 'team_id', label: 'Team', type: 'select', options: teams.map((team) => ({ value: team.id, label: team.name })) },
    { name: 'position', label: 'Position', type: 'text', max_length: 60 },
    { name: 'jersey_number', label: 'Jersey Number', type: 'number', max_length: 3 },
    { name: 'birth_date', label: 'Birth Date (YYYY-MM-DD)', type: 'text', max_length: 10 },
    { name: 'nationality', label: 'Nationality', type: 'text', max_length: 80 },
    { name: 'height_cm', label: 'Height (cm)', type: 'number', max_length: 3 },
    { name: 'weight_kg', label: 'Weight (kg)', type: 'number', max_length: 3 },
    { name: 'description', label: 'Biography', type: 'textarea', max_length: 4000, rows: 5 },
    { name: 'image_url', label: 'Photo', type: 'image' },
  ];
}

export function player_initial(player: Player | null, team_id: string): FormValues {
  return {
    name: player?.name ?? '',
    team_id: player?.team_id ?? team_id,
    position: player?.position ?? '',
    jersey_number: player?.jersey_number?.toString() ?? '',
    birth_date: player?.birth_date ?? '',
    nationality: player?.nationality ?? '',
    height_cm: player?.height_cm?.toString() ?? '',
    weight_kg: player?.weight_kg?.toString() ?? '',
    description: player?.description ?? '',
    image_url: player?.image_url ?? '',
  };
}

export function player_payload(values: FormValues): Payload {
  return {
    team_id: values.team_id,
    name: values.name,
    position: values.position,
    jersey_number: parse_whole_number(values.jersey_number ?? '', 'jersey number'),
    birth_date: values.birth_date,
    nationality: values.nationality,
    height_cm: parse_whole_number(values.height_cm ?? '', 'height'),
    weight_kg: parse_whole_number(values.weight_kg ?? '', 'weight'),
    description: values.description,
    image_url: values.image_url,
  };
}

export function match_fields(teams: { id: string; name: string }[]): FieldDef[] {
  const options = teams.map((team) => ({ value: team.id, label: team.name }));
  return [
    { name: 'home_team_id', label: 'Home Team', type: 'select', options },
    { name: 'away_team_id', label: 'Away Team', type: 'select', options },
    { name: 'played_on', label: 'Date (YYYY-MM-DD)', type: 'text', required: true, max_length: 10 },
    { name: 'venue', label: 'Venue', type: 'text', max_length: 160 },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'scheduled', label: 'Scheduled' },
        { value: 'final', label: 'Final' },
      ],
    },
    { name: 'home_score', label: 'Home Score', type: 'number', max_length: 3 },
    { name: 'away_score', label: 'Away Score', type: 'number', max_length: 3 },
  ];
}

export function match_initial(match: Match | null, team_id: string, teams: { id: string }[]): FormValues {
  const other = teams.find((team) => team.id !== team_id)?.id ?? '';
  return {
    home_team_id: match?.home_team_id ?? team_id,
    away_team_id: match?.away_team_id ?? other,
    played_on: match?.played_on ?? '',
    venue: match?.venue ?? '',
    status: match?.status ?? 'scheduled',
    home_score: match?.home_score?.toString() ?? '',
    away_score: match?.away_score?.toString() ?? '',
  };
}

export function match_payload(values: FormValues, sport_id: string): Payload {
  return {
    sport_id,
    home_team_id: values.home_team_id,
    away_team_id: values.away_team_id,
    played_on: values.played_on,
    venue: values.venue,
    status: values.status,
    home_score: parse_whole_number(values.home_score ?? '', 'home score'),
    away_score: parse_whole_number(values.away_score ?? '', 'away score'),
  };
}
