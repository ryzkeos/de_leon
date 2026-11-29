export const LEVELS = [
  { depth: 1, kind: 'event', label: 'Event', plural: 'Events', icon: 'trophy' },
  { depth: 2, kind: 'type', label: 'Sport Type', plural: 'Sport Types', icon: 'layers' },
  { depth: 3, kind: 'sport', label: 'Sport', plural: 'Sports', icon: 'ball' },
  { depth: 4, kind: 'division', label: 'Division', plural: 'Divisions', icon: 'users' },
  { depth: 5, kind: 'role', label: 'Role', plural: 'Roles', icon: 'shield' },
  { depth: 6, kind: 'player', label: 'Player', plural: 'Players', icon: 'user' },
  { depth: 7, kind: 'stat', label: 'Stat', plural: 'Stats', icon: 'chart' }
];

export const MAX_LEVEL = LEVELS.length;
export const level_for_depth = (depth) => LEVELS[Math.min(Math.max(depth, 1), MAX_LEVEL) - 1];
export const level_for_kind = (kind) => LEVELS.find((level) => level.kind === kind) || LEVELS[0];

export const SCHOOLS = [
  'College of Computing',
  'College of Engineering',
  'College of Business',
  'College of Education',
  'College of Nursing',
  'College of Arts and Sciences'
];

export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
