import { db } from "../database_connection";
import { create_schema } from "../schema";

const TABLES = ["audit_logs", "payments", "tickets", "slots", "areas", "levels", "vehicle_types", "users"];

export function seed_reset(): void {
  db.exec("PRAGMA foreign_keys = OFF");
  for (const table of TABLES) db.exec(`DROP TABLE IF EXISTS ${table}`);
  db.exec("PRAGMA foreign_keys = ON");
  create_schema();
}
