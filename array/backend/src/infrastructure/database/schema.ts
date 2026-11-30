import { db } from "./database_connection";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_no TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email TEXT UNIQUE COLLATE NOCASE,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin','manager','attendant')),
  password_hash TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS vehicle_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  base_minutes INTEGER NOT NULL CHECK (base_minutes > 0),
  base_fee_cents INTEGER NOT NULL CHECK (base_fee_cents >= 0),
  extra_hour_fee_cents INTEGER NOT NULL CHECK (extra_hour_fee_cents >= 0),
  daily_max_cents INTEGER NOT NULL CHECK (daily_max_cents >= 0),
  grace_minutes INTEGER NOT NULL DEFAULT 0 CHECK (grace_minutes >= 0),
  lost_ticket_fee_cents INTEGER NOT NULL DEFAULT 0 CHECK (lost_ticket_fee_cents >= 0),
  is_active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS levels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level_number INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS areas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level_id INTEGER NOT NULL REFERENCES levels(id),
  vehicle_type_id INTEGER NOT NULL REFERENCES vehicle_types(id),
  name TEXT NOT NULL,
  UNIQUE (level_id, name)
);
CREATE TABLE IF NOT EXISTS slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  area_id INTEGER NOT NULL REFERENCES areas(id),
  code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','occupied','inaccessible')),
  inaccessible_reason TEXT,
  UNIQUE (area_id, code)
);
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_no TEXT UNIQUE,
  plate_number TEXT NOT NULL,
  vehicle_type_id INTEGER NOT NULL REFERENCES vehicle_types(id),
  slot_id INTEGER NOT NULL REFERENCES slots(id),
  driver_name TEXT,
  contact_number TEXT,
  notes TEXT,
  entry_at TEXT NOT NULL,
  exit_at TEXT,
  issued_by INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paid')),
  is_lost INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_no TEXT UNIQUE,
  ticket_id INTEGER NOT NULL UNIQUE REFERENCES tickets(id),
  level_id INTEGER NOT NULL REFERENCES levels(id),
  vehicle_type_id INTEGER NOT NULL REFERENCES vehicle_types(id),
  duration_minutes INTEGER NOT NULL,
  parking_fee_cents INTEGER NOT NULL,
  lost_ticket_fee_cents INTEGER NOT NULL DEFAULT 0,
  amount_cents INTEGER NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('cash','card','ewallet')),
  amount_tendered_cents INTEGER NOT NULL,
  change_cents INTEGER NOT NULL DEFAULT 0,
  received_by INTEGER NOT NULL REFERENCES users(id),
  paid_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  details TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_plate ON tickets(plate_number);
CREATE UNIQUE INDEX IF NOT EXISTS idx_tickets_one_active_plate ON tickets(plate_number) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_slots_area_status ON slots(area_id, status);
CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at);
CREATE INDEX IF NOT EXISTS idx_payments_level ON payments(level_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
`;

const USER_EXTRA_COLUMNS = [
  ["avatar", "BLOB"],
  ["avatar_type", "TEXT"],
  ["avatar_updated_at", "TEXT"],
] as const;

export function create_schema(): void {
  db.exec(SCHEMA_SQL);
  const existing = new Set((db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map((column) => column.name));
  for (const [name, type] of USER_EXTRA_COLUMNS) {
    if (!existing.has(name)) db.exec(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
  }
}
