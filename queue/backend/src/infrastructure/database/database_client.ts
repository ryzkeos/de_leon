import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { env } from "../../config/environment.js";
import { SCHEMA_SQL } from "./schema.js";

mkdirSync(dirname(env.database_path), { recursive: true });

export const db = new Database(env.database_path);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(SCHEMA_SQL);

const user_columns = (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map((column) => column.name);
if (!user_columns.includes("avatar_version")) {
  db.exec("ALTER TABLE users ADD COLUMN avatar_data BLOB");
  db.exec("ALTER TABLE users ADD COLUMN avatar_type TEXT");
  db.exec("ALTER TABLE users ADD COLUMN avatar_version INTEGER NOT NULL DEFAULT 0");
}

db.exec("UPDATE queue_entries SET booth_id = NULL WHERE status = 'waiting' AND booth_id IS NOT NULL");
