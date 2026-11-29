import bcrypt from "bcryptjs";
import { query_one, run, with_transaction } from "../database_connection";
import { duration_minutes, parking_fee, type RateCard } from "../../../shared/utils/fee_utils";
import { seed_admin } from "./seed_admin";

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

export const STAFF = [
  { employee_no: "EMP-0002", full_name: "Maria Santos", username: "msantos", email: "manager@local.com", phone: "0917 555 0102", role: "manager", password: "manager777" },
  { employee_no: "EMP-0003", full_name: "Pedro Reyes", username: "preyes", email: "attendant@local.com", phone: "0917 555 0103", role: "attendant", password: "attendant777" },
] as const;

const ACTIVE_TICKETS = [
  ["ZXC 4455", "car", 1, "Car Area A", 125, "Juan Dela Cruz"],
  ["MCY 2210", "motorcycle", 1, "Motorcycle Area", 32, null],
  ["TRI 6601", "tricycle", 1, "Tricycle Area", 18, null],
  ["VAN 7788", "van", 2, "Van Area", 47, "Ana Villanueva"],
] as const;

const PAID_TICKETS = [
  ["NAB 1234", "car", 1, "Car Area A", 0, 95, "cash"],
  ["CDE 5821", "car", 2, "Car Area B", 0, 240, "card"],
  ["MTR 3310", "motorcycle", 1, "Motorcycle Area", 0, 70, "ewallet"],
  ["KLM 8842", "car", 1, "Car Area A", 1, 185, "cash"],
  ["TRK 9021", "truck", 3, "Truck Area", 1, 310, "cash"],
  ["PQR 1156", "car", 2, "Car Area B", 1, 60, "ewallet"],
  ["MCY 7710", "motorcycle", 3, "Motorcycle Overflow", 2, 130, "cash"],
  ["TRC 4403", "tricycle", 1, "Tricycle Area", 2, 85, "cash"],
  ["VAN 3098", "van", 2, "Van Area", 2, 420, "card"],
  ["STU 6627", "car", 1, "Car Area A", 3, 150, "cash"],
  ["MTR 5519", "motorcycle", 1, "Motorcycle Area", 3, 45, "ewallet"],
  ["TRK 1184", "truck", 3, "Truck Area", 4, 600, "card"],
  ["WXY 2271", "car", 2, "Car Area B", 4, 205, "cash"],
  ["VAN 9930", "van", 2, "Van Area", 5, 120, "cash"],
] as const;

function id_of(sql: string, ...params: (string | number)[]): number {
  return query_one<{ id: number }>(sql, ...params)!.id;
}

function stamp_number(prefix: string, iso: string, id: number): string {
  return `${prefix}-${iso.slice(0, 10).replaceAll("-", "")}-${String(id).padStart(6, "0")}`;
}

function pick_slot(level_number: number, area_name: string, only_available: boolean, index: number): number {
  const row = query_one<{ id: number }>(
    `SELECT s.id FROM slots s JOIN areas a ON a.id = s.area_id JOIN levels l ON l.id = a.level_id
     WHERE l.level_number = ? AND a.name = ? ${only_available ? "AND s.status = 'available'" : ""} ORDER BY s.code LIMIT 1 OFFSET ?`,
    level_number,
    area_name,
    only_available ? 0 : index % 4,
  );
  return row!.id;
}

export function seed_info() {
  const admin = seed_admin();
  with_transaction(() => {
    for (const t of VEHICLE_TYPES) {
      run("INSERT OR IGNORE INTO vehicle_types (code, name, description, base_minutes, base_fee_cents, extra_hour_fee_cents, daily_max_cents, grace_minutes, lost_ticket_fee_cents) VALUES (?,?,?,?,?,?,?,?,?)", ...t);
    }
    for (const level of LAYOUT) {
      run("INSERT OR IGNORE INTO levels (level_number, name) VALUES (?,?)", level.number, level.name);
      const level_id = id_of("SELECT id FROM levels WHERE level_number = ?", level.number);
      for (const [area_name, type_code, prefix, count] of level.areas) {
        const type_id = id_of("SELECT id FROM vehicle_types WHERE code = ?", type_code);
        run("INSERT OR IGNORE INTO areas (level_id, vehicle_type_id, name) VALUES (?,?,?)", level_id, type_id, area_name);
        const area_id = id_of("SELECT id FROM areas WHERE level_id = ? AND name = ?", level_id, area_name);
        for (let i = 1; i <= count; i++) run("INSERT OR IGNORE INTO slots (area_id, code) VALUES (?,?)", area_id, `${prefix}-${String(i).padStart(2, "0")}`);
      }
    }
    for (const s of STAFF) {
      run("INSERT OR IGNORE INTO users (employee_no, full_name, username, email, phone, role, password_hash) VALUES (?,?,?,?,?,?,?)", s.employee_no, s.full_name, s.username, s.email, s.phone, s.role, bcrypt.hashSync(s.password, 12));
    }
    if (query_one("SELECT id FROM tickets LIMIT 1")) return;
    const attendant = id_of("SELECT id FROM users WHERE email = ?", STAFF[1].email);
    const now = Date.now();

    ACTIVE_TICKETS.forEach(([plate, type_code, level_number, area_name, minutes, driver]) => {
      const slot_id = pick_slot(level_number, area_name, true, 0);
      const entry = new Date(now - minutes * 60000).toISOString();
      const ticket_id = run("INSERT INTO tickets (plate_number, vehicle_type_id, slot_id, driver_name, entry_at, issued_by) VALUES (?,?,?,?,?,?)", plate.replace(/\s+/g, ""), id_of("SELECT id FROM vehicle_types WHERE code = ?", type_code), slot_id, driver, entry, attendant).id;
      run("UPDATE tickets SET ticket_no = ? WHERE id = ?", stamp_number("TKT", entry, ticket_id), ticket_id);
      run("UPDATE slots SET status = 'occupied' WHERE id = ?", slot_id);
    });

    PAID_TICKETS.forEach(([plate, type_code, level_number, area_name, days_ago, minutes, method], index) => {
      const type = query_one<RateCard & { id: number }>("SELECT * FROM vehicle_types WHERE code = ?", type_code)!;
      const slot_id = pick_slot(level_number, area_name, false, index);
      const exit = new Date(now - days_ago * 86400000 - (index % 5) * 3600000).toISOString();
      const entry = new Date(new Date(exit).getTime() - minutes * 60000).toISOString();
      const ticket_id = run("INSERT INTO tickets (plate_number, vehicle_type_id, slot_id, entry_at, exit_at, issued_by, status) VALUES (?,?,?,?,?,?, 'paid')", plate.replace(/\s+/g, ""), type.id, slot_id, entry, exit, attendant).id;
      run("UPDATE tickets SET ticket_no = ? WHERE id = ?", stamp_number("TKT", entry, ticket_id), ticket_id);
      const fee = parking_fee(duration_minutes(entry, exit), type);
      const tendered = method === "cash" ? Math.ceil(fee / 10000) * 10000 : fee;
      const level_id = id_of("SELECT a.level_id id FROM slots s JOIN areas a ON a.id = s.area_id WHERE s.id = ?", slot_id);
      const payment_id = run(
        `INSERT INTO payments (ticket_id, level_id, vehicle_type_id, duration_minutes, parking_fee_cents, lost_ticket_fee_cents, amount_cents, method, amount_tendered_cents, change_cents, received_by, paid_at)
         VALUES (?,?,?,?,?,0,?,?,?,?,?,?)`,
        ticket_id, level_id, type.id, duration_minutes(entry, exit), fee, fee, method, tendered, tendered - fee, attendant, exit,
      ).id;
      run("UPDATE payments SET receipt_no = ? WHERE id = ?", stamp_number("RCP", exit, payment_id), payment_id);
    });
  });
  return { admin, staff: STAFF, vehicle_types: VEHICLE_TYPES.length, levels: LAYOUT.length, tickets: ACTIVE_TICKETS.length + PAID_TICKETS.length };
}
