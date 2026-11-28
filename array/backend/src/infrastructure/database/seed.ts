import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { ENV } from "../../config/environment";
import { query_one, run, with_transaction } from "./database_connection";
import { create_schema } from "./schema";

const VEHICLE_TYPES = [
  ["car", "Car", "Sedans, hatchbacks and SUVs", 60, 5000, 3000, 30000, 15, 20000],
  ["motorcycle", "Motorcycle", "Two wheeled vehicles", 60, 2000, 1000, 10000, 15, 10000],
  ["tricycle", "Tricycle", "Motorized tricycles", 60, 3000, 1500, 15000, 15, 15000],
  ["van", "Van", "Vans and minibuses", 60, 7000, 4000, 40000, 15, 30000],
  ["truck", "Truck", "Light and heavy trucks", 60, 10000, 6000, 60000, 15, 50000],
] as const;

const LAYOUT = [
  { number: 1, name: "Ground Floor", areas: [["Car Area A", "car", "C1", 10], ["Motorcycle Area", "motorcycle", "M1", 10], ["Tricycle Area", "tricycle", "T1", 5]] },
  { number: 2, name: "Second Floor", areas: [["Car Area B", "car", "C2", 12], ["Van Area", "van", "V2", 6]] },
  { number: 3, name: "Third Floor", areas: [["Truck Area", "truck", "K3", 4], ["Motorcycle Overflow", "motorcycle", "M3", 8]] },
] as const;

export function seed_database(): { admin_password: string | null } {
  create_schema();
  let admin_password: string | null = null;
  with_transaction(() => {
    if (!query_one("SELECT id FROM users LIMIT 1")) {
      admin_password = ENV.seed_admin_password || crypto.randomBytes(9).toString("base64url");
      run(
        "INSERT INTO users (employee_no, full_name, username, email, role, password_hash) VALUES (?,?,?,?,?,?)",
        "EMP-0001",
        "System Admin",
        "admin",
        ENV.seed_admin_email,
        "admin",
        bcrypt.hashSync(admin_password, 12),
      );
      if (ENV.seed_admin_password) admin_password = null;
    }
    if (!query_one("SELECT id FROM vehicle_types LIMIT 1")) {
      for (const t of VEHICLE_TYPES) {
        run(
          "INSERT INTO vehicle_types (code, name, description, base_minutes, base_fee_cents, extra_hour_fee_cents, daily_max_cents, grace_minutes, lost_ticket_fee_cents) VALUES (?,?,?,?,?,?,?,?,?)",
          ...t,
        );
      }
    }
    if (!query_one("SELECT id FROM levels LIMIT 1")) {
      for (const level of LAYOUT) {
        const level_id = run("INSERT INTO levels (level_number, name) VALUES (?,?)", level.number, level.name).id;
        for (const [area_name, type_code, prefix, count] of level.areas) {
          const type = query_one<{ id: number }>("SELECT id FROM vehicle_types WHERE code = ?", type_code);
          const area_id = run("INSERT INTO areas (level_id, vehicle_type_id, name) VALUES (?,?,?)", level_id, type!.id, area_name).id;
          for (let i = 1; i <= count; i++) {
            run("INSERT INTO slots (area_id, code) VALUES (?,?)", area_id, `${prefix}-${String(i).padStart(2, "0")}`);
          }
        }
      }
    }
  });
  return { admin_password };
}

if (process.argv[1]?.endsWith("seed.ts")) {
  const result = seed_database();
  console.log(result.admin_password ? `admin password: ${result.admin_password}` : "seed done");
}
