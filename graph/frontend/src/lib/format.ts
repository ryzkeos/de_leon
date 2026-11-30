import type { Amenity, CourtSurface, CourtType, SportType } from '../types';

const SPORT_LABELS: Record<string, string> = {
  tennis: 'Tennis',
  basketball: 'Basketball',
  football: 'Football',
  volleyball: 'Volleyball',
  badminton: 'Badminton',
  padel: 'Padel',
  pickleball: 'Pickleball',
  futsal: 'Futsal',
  squash: 'Squash',
  table_tennis: 'Table Tennis',
  handball: 'Handball',
  cricket: 'Cricket',
  rugby: 'Rugby',
  hockey: 'Hockey',
  netball: 'Netball',
  other: 'Other',
};

const SURFACE_LABELS: Record<string, string> = {
  hard: 'Hard Court',
  clay: 'Clay',
  grass: 'Grass',
  artificial_grass: 'Artificial Grass',
  wood: 'Wood',
  synthetic: 'Synthetic',
  concrete: 'Concrete',
  asphalt: 'Asphalt',
  carpet: 'Carpet',
  other: 'Other',
};

const COURT_TYPE_LABELS: Record<string, string> = {
  indoor: 'Indoor',
  outdoor: 'Outdoor',
  covered: 'Covered',
};

/** `table_tennis` becomes `Table Tennis`. Every underscore is replaced. */
export function titleCaseToken(value: string): string {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function sportLabel(sportType: string): string {
  return SPORT_LABELS[sportType] || titleCaseToken(sportType);
}

export function surfaceLabel(surface: string): string {
  return SURFACE_LABELS[surface] || titleCaseToken(surface);
}

export function courtTypeLabel(courtType: string): string {
  return COURT_TYPE_LABELS[courtType] || titleCaseToken(courtType);
}

export function amenityLabel(amenity: string): string {
  return titleCaseToken(amenity);
}

export function formatCurrency(amount: number, _currency = 'PHP', decimals = 0): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/**
 * A date-only value (`YYYY-MM-DD`) is parsed as local midnight. Parsing it as
 * plain `new Date(value)` treats it as UTC and shifts the day for anyone
 * west of Greenwich.
 */
export function parseLocalDate(date: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!match) return new Date(date);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }
): string {
  return parseLocalDate(date).toLocaleDateString('en-US', options);
}

export function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Not Set';
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Today in local time as `YYYY-MM-DD`. */
export function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Yesterday in local time as `YYYY-MM-DD`. */
export function yesterdayISO(): string {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatDuration(startTime: string, endTime: string): string {
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);
  const minutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  if (!Number.isFinite(minutes) || minutes <= 0) return 'Not Set';
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours === 0) return `${remainder} Min`;
  if (remainder === 0) return `${hours} Hour${hours === 1 ? '' : 's'}`;
  return `${hours} Hour${hours === 1 ? '' : 's'} ${remainder} Min`;
}

export const SPORT_TYPES: SportType[] = [
  'tennis', 'basketball', 'football', 'volleyball', 'padel',
  'badminton', 'pickleball', 'futsal', 'squash', 'table_tennis',
  'handball', 'cricket', 'rugby', 'hockey', 'netball',
];

export const COURT_SURFACES: CourtSurface[] = [
  'hard', 'clay', 'grass', 'artificial_grass', 'wood',
  'synthetic', 'concrete', 'asphalt', 'carpet',
];

export const COURT_TYPE_VALUES: CourtType[] = ['indoor', 'outdoor', 'covered'];

export const ALL_AMENITIES: Amenity[] = [
  'lights', 'heating', 'air_conditioning', 'changing_rooms', 'showers', 'lockers',
  'parking', 'water_fountain', 'seating', 'scoreboard', 'net', 'hoops', 'goals',
  'lines_marked', 'equipment_rental', 'coaching_available', 'wifi', 'cafe', 'pro_shop',
];
