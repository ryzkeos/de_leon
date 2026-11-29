import { randomUUID } from 'node:crypto';
import { transaction } from './database.js';
import { count_rows, insert_match, insert_player, insert_sport, insert_team } from './queries.js';

interface SportPlan {
  name: string;
  description: string;
  positions: string[];
  squad: number;
  numbers: [number, number];
  height: [number, number];
  weight: [number, number];
  max_score: number;
  allow_draw: boolean;
  teams: { name: string; city: string; venue: string; founded: number }[];
}

const first_names = ['Miguel', 'Jose', 'Carlo', 'Rafael', 'Andre', 'Paolo', 'Marco', 'Luis', 'Daniel', 'Gabriel', 'Nico', 'Enzo', 'Rico', 'Jared', 'Kenji', 'Samuel', 'Theo', 'Ivan', 'Lance', 'Dennis', 'Aldo', 'Victor', 'Joel', 'Ramon'];
const last_names = ['Reyes', 'Santos', 'Cruz', 'Bautista', 'Garcia', 'Mendoza', 'Torres', 'Navarro', 'Castillo', 'Ramos', 'Aquino', 'Villanueva', 'Domingo', 'Salazar', 'Pascual', 'Valdez', 'Soriano', 'Dizon', 'Lim', 'Tan', 'Gomez', 'Flores', 'Morales', 'Rivera'];
const nationalities = ['Philippines', 'Philippines', 'Philippines', 'Spain', 'Brazil', 'Japan', 'Australia', 'United States'];

const plans: SportPlan[] = [
  {
    name: 'Football',
    description: 'The beautiful game, played on grass.',
    positions: ['Goalkeeper', 'Defender', 'Defender', 'Midfielder', 'Midfielder', 'Forward', 'Forward'],
    squad: 7,
    numbers: [1, 30],
    height: [168, 196],
    weight: [62, 88],
    max_score: 4,
    allow_draw: true,
    teams: [
      { name: 'Harbor City FC', city: 'Manila', venue: 'Bayside Stadium', founded: 1954 },
      { name: 'Northgate United', city: 'Quezon City', venue: 'Northgate Field', founded: 1968 },
      { name: 'Mountain Rovers', city: 'Baguio', venue: 'Pine Ridge Ground', founded: 1977 },
      { name: 'Southern Tide', city: 'Cebu', venue: 'Tide Arena', founded: 1982 },
      { name: 'Eastern Lions', city: 'Davao', venue: 'Lion Park', founded: 1991 },
    ],
  },
  {
    name: 'Basketball',
    description: 'Fast, high scoring and loud.',
    positions: ['Point Guard', 'Shooting Guard', 'Small Forward', 'Power Forward', 'Center', 'Guard', 'Forward'],
    squad: 7,
    numbers: [0, 99],
    height: [175, 211],
    weight: [70, 112],
    max_score: 118,
    allow_draw: false,
    teams: [
      { name: 'Manila Hoopers', city: 'Manila', venue: 'Rizal Coliseum', founded: 1975 },
      { name: 'Cebu Wave', city: 'Cebu', venue: 'Wave Dome', founded: 1986 },
      { name: 'Davao Hawks', city: 'Davao', venue: 'Hawk Center', founded: 1990 },
      { name: 'Iloilo Thunder', city: 'Iloilo', venue: 'Thunder Hall', founded: 1998 },
    ],
  },
  {
    name: 'Volleyball',
    description: 'Teamwork above the net.',
    positions: ['Setter', 'Outside Hitter', 'Outside Hitter', 'Middle Blocker', 'Middle Blocker', 'Opposite', 'Libero'],
    squad: 7,
    numbers: [1, 20],
    height: [165, 200],
    weight: [58, 90],
    max_score: 3,
    allow_draw: false,
    teams: [
      { name: 'Bay Spikers', city: 'Manila', venue: 'Bay Gym', founded: 2002 },
      { name: 'Highland Smash', city: 'Baguio', venue: 'Highland Court', founded: 2006 },
      { name: 'Island Aces', city: 'Bohol', venue: 'Aces Arena', founded: 2010 },
      { name: 'Capital Storm', city: 'Quezon City', venue: 'Storm Dome', founded: 2013 },
    ],
  },
  {
    name: 'Baseball',
    description: 'Slow build, sudden drama.',
    positions: ['Pitcher', 'Catcher', 'First Base', 'Shortstop', 'Third Base', 'Outfielder', 'Outfielder'],
    squad: 7,
    numbers: [1, 60],
    height: [170, 198],
    weight: [68, 105],
    max_score: 9,
    allow_draw: false,
    teams: [
      { name: 'Luzon Sluggers', city: 'Angeles', venue: 'Slugger Park', founded: 1961 },
      { name: 'Visayas Pirates', city: 'Cebu', venue: 'Pirate Cove', founded: 1972 },
      { name: 'Mindanao Bears', city: 'Davao', venue: 'Bear Field', founded: 1985 },
      { name: 'Metro Comets', city: 'Manila', venue: 'Comet Yard', founded: 1999 },
    ],
  },
];

function make_random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

export interface SeedSummary {
  sports: number;
  teams: number;
  players: number;
  matches: number;
}

export function seed_sample_data(): SeedSummary | null {
  if (count_rows('sports') > 0) return null;
  const random = make_random(20261127);
  const between = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
  const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)]!;

  transaction(() => {
    for (const plan of plans) {
      const sport_id = randomUUID();
      insert_sport({ id: sport_id, name: plan.name, description: plan.description, image_url: '' });

      const teams = plan.teams.map((entry) => {
        const id = randomUUID();
        insert_team({
          id,
          sport_id,
          name: entry.name,
          city: entry.city,
          venue: entry.venue,
          founded_year: entry.founded,
          description: `${entry.name} play their home games at ${entry.venue} in ${entry.city}.`,
          image_url: '',
        });
        const used = new Set<number>();
        for (let slot = 0; slot < plan.squad; slot += 1) {
          let number = between(plan.numbers[0], plan.numbers[1]);
          while (used.has(number)) number = between(plan.numbers[0], plan.numbers[1]);
          used.add(number);
          const name = `${pick(first_names)} ${pick(last_names)}`;
          const position = plan.positions[slot % plan.positions.length]!;
          insert_player({
            id: randomUUID(),
            team_id: id,
            name,
            position,
            jersey_number: number,
            birth_date: `${between(1989, 2004)}-${pad(between(1, 12))}-${pad(between(1, 28))}`,
            nationality: pick(nationalities),
            height_cm: between(plan.height[0], plan.height[1]),
            weight_kg: between(plan.weight[0], plan.weight[1]),
            description: `${name} plays as ${position.toLowerCase()} for ${entry.name}.`,
            image_url: '',
          });
        }
        return { id, venue: entry.venue };
      });

      let round = 0;
      for (let home = 0; home < teams.length; home += 1) {
        for (let away = home + 1; away < teams.length; away += 1) {
          const swap = (home + away) % 2 === 1;
          const home_team = swap ? teams[away]! : teams[home]!;
          const away_team = swap ? teams[home]! : teams[away]!;
          round += 1;
          const month = 8 + Math.floor((round - 1) / 6);
          const day = ((round - 1) % 6) * 4 + 3;
          const is_final = round <= Math.ceil(teams.length * (teams.length - 1) * 0.35) + 3;
          let home_score = between(0, plan.max_score);
          let away_score = between(0, plan.max_score);
          if (!plan.allow_draw) {
            if (plan.name === 'Volleyball') {
              home_score = 3;
              away_score = between(0, 2);
              if (random() > 0.5) [home_score, away_score] = [away_score, home_score];
            } else if (home_score === away_score) away_score += 1;
          }
          insert_match({
            id: randomUUID(),
            sport_id,
            home_team_id: home_team.id,
            away_team_id: away_team.id,
            played_on: `2026-${pad(month)}-${pad(day)}`,
            venue: home_team.venue,
            home_score: is_final ? home_score : null,
            away_score: is_final ? away_score : null,
            status: is_final ? 'final' : 'scheduled',
          });
        }
      }
    }
  });
  return {
    sports: count_rows('sports'),
    teams: count_rows('teams'),
    players: count_rows('players'),
    matches: count_rows('matches'),
  };
}
