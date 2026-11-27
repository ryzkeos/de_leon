export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','staff','participant')),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS participant_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  birth_date TEXT,
  sex TEXT CHECK (sex IN ('female','male','other','undisclosed')),
  address TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  venue TEXT NOT NULL,
  event_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  registration_opens_at TEXT,
  registration_closes_at TEXT,
  max_tickets INTEGER NOT NULL CHECK (max_tickets > 0),
  booth_count INTEGER NOT NULL CHECK (booth_count >= 0),
  claim_window_minutes INTEGER NOT NULL CHECK (claim_window_minutes > 0),
  requires_waiver INTEGER NOT NULL DEFAULT 0,
  waiver_text TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','open','running','finished','closed','cancelled')),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS booths (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id),
  number INTEGER NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  staff_user_id INTEGER REFERENCES users(id),
  UNIQUE (event_id, number)
);

CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  number TEXT NOT NULL,
  seq INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued','registered','joined','finished','claimed','expired','cancelled')),
  waiver_accepted_at TEXT,
  registered_at TEXT,
  joined_at TEXT,
  finished_at TEXT,
  claimed_at TEXT,
  expired_at TEXT,
  cancelled_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (event_id, number),
  UNIQUE (event_id, seq)
);
CREATE UNIQUE INDEX IF NOT EXISTS ticket_one_active_per_person
  ON tickets (event_id, user_id) WHERE status NOT IN ('cancelled','expired');

CREATE TABLE IF NOT EXISTS queue_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id),
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  booth_id INTEGER REFERENCES booths(id),
  queue_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','serving','claimed','expired','skipped','removed')),
  queued_at TEXT NOT NULL,
  called_at TEXT,
  completed_at TEXT,
  expires_at TEXT NOT NULL,
  UNIQUE (event_id, queue_number)
);
CREATE UNIQUE INDEX IF NOT EXISTS entry_one_active_per_ticket
  ON queue_entries (ticket_id) WHERE status IN ('waiting','serving');
CREATE UNIQUE INDEX IF NOT EXISTS entry_one_serving_per_booth
  ON queue_entries (booth_id) WHERE status = 'serving';
CREATE INDEX IF NOT EXISTS entry_lookup ON queue_entries (event_id, booth_id, status);

CREATE TABLE IF NOT EXISTS activity_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER REFERENCES events(id),
  ticket_id INTEGER REFERENCES tickets(id),
  actor_user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS activity_by_event ON activity_log (event_id, id DESC);
`;
