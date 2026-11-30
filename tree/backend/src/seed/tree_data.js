import { FEMALE_FIRST, LAST_NAMES, MALE_FIRST, SCHOOLS } from './names.js';

export const LEVELS = [
  { depth: 1, kind: 'event', label: 'Event', plural: 'Events' },
  { depth: 2, kind: 'type', label: 'Sport Type', plural: 'Sport Types' },
  { depth: 3, kind: 'sport', label: 'Sport', plural: 'Sports' },
  { depth: 4, kind: 'division', label: 'Division', plural: 'Divisions' },
  { depth: 5, kind: 'role', label: 'Role', plural: 'Roles' },
  { depth: 6, kind: 'player', label: 'Player', plural: 'Players' },
  { depth: 7, kind: 'stat', label: 'Stat', plural: 'Stats' }
];

const R = (label, short, min, max, decimals = 1) => ({ label, short, min, max, decimals });
const WIN_RATE = { label: 'Win Rate', short: 'WR%', derived: 'win_rate' };

const BASKETBALL = {
  name: 'Basketball',
  divisions: ['Men', 'Women'],
  players_per_role: 5,
  height: [168, 208],
  roles: [
    { name: 'Point Guard', slots: 3, stats: [R('Points per Game', 'PPG', 11, 22), R('Assists per Game', 'APG', 5.5, 10.5), R('Rebounds per Game', 'RPG', 2.5, 5.5), R('Steals per Game', 'SPG', 1, 2.6), R('Field Goal %', 'FG%', 38, 48)] },
    { name: 'Shooting Guard', slots: 3, stats: [R('Points per Game', 'PPG', 14, 26), R('Three Point %', '3P%', 32, 42), R('Assists per Game', 'APG', 2.5, 5.5), R('Rebounds per Game', 'RPG', 3, 6), R('Steals per Game', 'SPG', 0.8, 2)] },
    { name: 'Small Forward', slots: 2, stats: [R('Points per Game', 'PPG', 12, 22), R('Rebounds per Game', 'RPG', 5, 8), R('Assists per Game', 'APG', 2.5, 5), R('Steals per Game', 'SPG', 0.8, 1.8), R('Field Goal %', 'FG%', 42, 52)] },
    { name: 'Power Forward', slots: 2, stats: [R('Points per Game', 'PPG', 10, 19), R('Rebounds per Game', 'RPG', 7, 11), R('Blocks per Game', 'BPG', 0.6, 1.8), R('Field Goal %', 'FG%', 46, 56), R('Assists per Game', 'APG', 1.2, 3.2)] },
    { name: 'Center', slots: 2, stats: [R('Points per Game', 'PPG', 9, 18), R('Rebounds per Game', 'RPG', 9, 14), R('Blocks per Game', 'BPG', 1.2, 3), R('Field Goal %', 'FG%', 50, 62), R('Assists per Game', 'APG', 0.8, 2.5)] }
  ]
};

const VOLLEYBALL = {
  name: 'Volleyball',
  divisions: ['Men', 'Women'],
  players_per_role: 4,
  height: [165, 205],
  roles: [
    { name: 'Setter', slots: 2, stats: [R('Assists per Set', 'AST/S', 8, 11.5), R('Digs per Set', 'DIG/S', 1.5, 3), R('Service Aces per Set', 'ACE/S', 0.1, 0.5, 2), R('Blocks per Set', 'BLK/S', 0.2, 0.7, 2), R('Points per Set', 'PTS/S', 1, 2.2)] },
    { name: 'Outside Hitter', slots: 3, stats: [R('Kills per Set', 'K/S', 3.2, 5.2), R('Digs per Set', 'DIG/S', 1.8, 3.5), R('Service Aces per Set', 'ACE/S', 0.2, 0.6, 2), R('Hitting %', 'HIT%', 24, 38), R('Points per Set', 'PTS/S', 3.5, 5.5)] },
    { name: 'Opposite Hitter', slots: 2, stats: [R('Kills per Set', 'K/S', 3.8, 5.8), R('Blocks per Set', 'BLK/S', 0.4, 0.9, 2), R('Hitting %', 'HIT%', 26, 40), R('Service Aces per Set', 'ACE/S', 0.2, 0.6, 2), R('Points per Set', 'PTS/S', 4, 6)] },
    { name: 'Middle Blocker', slots: 3, stats: [R('Blocks per Set', 'BLK/S', 0.8, 1.6, 2), R('Kills per Set', 'K/S', 1.8, 3.2), R('Hitting %', 'HIT%', 34, 52), R('Service Aces per Set', 'ACE/S', 0.1, 0.4, 2), R('Points per Set', 'PTS/S', 2.5, 4)] },
    { name: 'Libero', slots: 2, stats: [R('Digs per Set', 'DIG/S', 3.5, 5.5), R('Reception %', 'REC%', 58, 78), R('Dig Accuracy %', 'DIG%', 60, 80), R('Assists per Set', 'AST/S', 0.4, 1.2), R('Matches Played', 'MP', 10, 24, 0)] }
  ]
};

const FOOTBALL = {
  name: 'Football',
  divisions: ['Men', 'Women'],
  height: [160, 194],
  roles: [
    { name: 'Goalkeeper', slots: 2, players: 4, stats: [R('Saves per Game', 'SV/G', 2.2, 4.5), R('Clean Sheets', 'CS', 2, 9, 0), R('Save %', 'SV%', 66, 82), R('Goals Conceded per Game', 'GA/G', 0.6, 1.6), R('Matches Played', 'MP', 12, 24, 0)] },
    { name: 'Defender', slots: 4, players: 7, stats: [R('Tackles per Game', 'TKL/G', 1.8, 3.6), R('Interceptions per Game', 'INT/G', 1.2, 2.8), R('Clearances per Game', 'CLR/G', 2, 5), R('Pass Accuracy %', 'PASS%', 72, 88), R('Goals', 'G', 0, 3, 0)] },
    { name: 'Midfielder', slots: 4, players: 7, stats: [R('Assists', 'A', 2, 9, 0), R('Pass Accuracy %', 'PASS%', 78, 91), R('Key Passes per Game', 'KP/G', 0.8, 2.6), R('Goals', 'G', 1, 8, 0), R('Tackles per Game', 'TKL/G', 1.2, 3)] },
    { name: 'Forward', slots: 3, players: 6, stats: [R('Goals', 'G', 6, 18, 0), R('Assists', 'A', 1, 8, 0), R('Shots on Target per Game', 'SOT/G', 1.1, 3), R('Conversion %', 'CONV%', 14, 30), R('Matches Played', 'MP', 12, 24, 0)] }
  ]
};

const BADMINTON = {
  name: 'Badminton',
  divisions: ['Men', 'Women'],
  roles: [
    { name: 'Singles', slots: 2, players: 5, stats: [R('Wins', 'W', 8, 20, 0), R('Losses', 'L', 2, 9, 0), WIN_RATE, R('Smash Winners per Match', 'SMH/M', 3, 9), R('Matches Played', 'MP', 12, 30, 0)] },
    { name: 'Doubles', slots: 4, players: 6, stats: [R('Wins', 'W', 8, 20, 0), R('Losses', 'L', 2, 9, 0), WIN_RATE, R('Net Points per Match', 'NET/M', 2, 8), R('Matches Played', 'MP', 12, 30, 0)] }
  ]
};

const TABLE_TENNIS = {
  name: 'Table Tennis',
  divisions: ['Men', 'Women'],
  roles: [
    { name: 'Singles', slots: 2, players: 4, stats: [R('Wins', 'W', 8, 22, 0), R('Losses', 'L', 2, 10, 0), WIN_RATE, R('Serve Points %', 'SRV%', 48, 68), R('Matches Played', 'MP', 12, 34, 0)] },
    { name: 'Team Event', slots: 2, players: 4, stats: [R('Wins', 'W', 6, 18, 0), R('Losses', 'L', 2, 9, 0), WIN_RATE, R('Rally Wins %', 'RLY%', 46, 66), R('Matches Played', 'MP', 10, 28, 0)] }
  ]
};

const MOBILE_LEGENDS = {
  name: 'Mobile Legends',
  divisions: ['Mixed'],
  players_per_role: 4,
  roles: ['Gold Lane', 'EXP Lane', 'Mid Lane', 'Jungle', 'Roam'].map((name) => ({
    name,
    slots: 1,
    stats: [R('KDA Ratio', 'KDA', 3, 7.5), R('Win Rate', 'WR%', 52, 74), R('Gold per Minute', 'GPM', 550, 820, 0), R('Games Played', 'GP', 20, 60, 0), R('MVP Awards', 'MVP', 2, 14, 0)]
  }))
};

export const EVENT = {
  name: 'IT Olympics',
  meta: { venue: 'University Gymnasium', dates: 'February 12 to 16, 2027', host: 'College of Computing' },
  types: [
    { name: 'Team Sports', sports: [BASKETBALL, VOLLEYBALL, FOOTBALL] },
    { name: 'Racket Sports', sports: [BADMINTON, TABLE_TENNIS] },
    { name: 'Esports', sports: [MOBILE_LEGENDS] }
  ]
};

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function make_generator(seed = 2027) {
  const random = mulberry32(seed);
  const used_names = new Set();
  const between = (min, max) => min + random() * (max - min);
  const pick_from = (list) => list[Math.floor(random() * list.length)];

  function player_name(division) {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const pool = division === 'Men' ? MALE_FIRST : division === 'Women' ? FEMALE_FIRST : random() < 0.5 ? MALE_FIRST : FEMALE_FIRST;
      const name = `${pick_from(pool)} ${pick_from(LAST_NAMES)}`;
      if (!used_names.has(name)) {
        used_names.add(name);
        return name;
      }
    }
    throw new Error('Ran out of player names.');
  }

  function format(value, decimals) {
    return decimals === 0 ? String(Math.round(value)) : value.toFixed(decimals);
  }

  function player_stats(role) {
    const stats = [];
    for (const def of role.stats) {
      if (def.derived === 'win_rate') {
        const wins = Number(stats.find((item) => item.label === 'Wins').value);
        const losses = Number(stats.find((item) => item.label === 'Losses').value);
        stats.push({ label: def.label, short: def.short, value: format((wins / (wins + losses)) * 100, 1) });
      } else {
        stats.push({ label: def.label, short: def.short, value: format(between(def.min, def.max), def.decimals) });
      }
    }
    return stats;
  }

  function player(sport, division, role, used_numbers) {
    let jersey = Math.floor(between(0, 99));
    while (used_numbers.has(jersey)) jersey = (jersey + 1) % 100;
    used_numbers.add(jersey);
    const year = 1 + Math.floor(random() * 4);
    const stats = player_stats(role);
    const meta = {
      school: pick_from(SCHOOLS),
      year_level: year,
      age: 17 + year + Math.floor(random() * 3),
      jersey,
      headline: stats.slice(0, 3).map((stat) => ({ short: stat.short, value: stat.value }))
    };
    if (sport.height) meta.height_cm = Math.round(between(sport.height[0], sport.height[1]));
    return { name: player_name(division), meta, stats };
  }

  return { player };
}
