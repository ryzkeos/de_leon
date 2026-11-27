import { query_all, query_one, run, with_transaction } from "../../infrastructure/database/database_connection";
import { bad_request, conflict, not_found } from "../../core/errors/application_error";
import { duration_minutes, parking_fee, type RateCard } from "../../shared/utils/fee_utils";
import { normalize_plate } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";

export interface TicketInput {
  plate_number: string;
  vehicle_type_id: number;
  level_id?: number | null;
  slot_id?: number | null;
  driver_name: string | null;
  contact_number: string | null;
  notes: string | null;
}

const TICKET_SELECT = `
  SELECT t.id, t.ticket_no, t.plate_number, t.driver_name, t.contact_number, t.notes, t.entry_at, t.exit_at, t.status, t.is_lost,
         vt.id vehicle_type_id, vt.name vehicle_type_name, s.id slot_id, s.code slot_code, a.name area_name,
         l.id level_id, l.name level_name, u.full_name issued_by_name
  FROM tickets t
  JOIN vehicle_types vt ON vt.id = t.vehicle_type_id
  JOIN slots s ON s.id = t.slot_id
  JOIN areas a ON a.id = s.area_id
  JOIN levels l ON l.id = a.level_id
  JOIN users u ON u.id = t.issued_by`;

export function get_ticket(id: number) {
  const ticket = query_one(`${TICKET_SELECT} WHERE t.id = ?`, id);
  if (!ticket) throw not_found("Ticket");
  return ticket;
}

export function issue_ticket(input: TicketInput, user_id: number, ip: string) {
  const plate = normalize_plate(input.plate_number);
  const id = with_transaction(() => {
    const type = query_one<{ id: number; is_active: number }>("SELECT id, is_active FROM vehicle_types WHERE id = ?", input.vehicle_type_id);
    if (!type || !type.is_active) throw bad_request("Vehicle Type Is Not Available", { vehicle_type_id: "Choose An Active Vehicle Type" });
    if (query_one("SELECT id FROM tickets WHERE plate_number = ? AND status = 'active'", plate)) {
      throw conflict("This Plate Number Already Has An Active Ticket", "duplicate_plate");
    }
    let slot_id = input.slot_id ?? null;
    if (slot_id) {
      const slot = query_one<{ status: string; vehicle_type_id: number; level_active: number }>(
        "SELECT s.status, a.vehicle_type_id, l.is_active level_active FROM slots s JOIN areas a ON a.id = s.area_id JOIN levels l ON l.id = a.level_id WHERE s.id = ?",
        slot_id,
      );
      if (!slot) throw bad_request("Slot Not Found", { slot_id: "Choose A Valid Slot" });
      if (slot.status !== "available" || !slot.level_active) throw conflict("Slot Is Not Available");
      if (slot.vehicle_type_id !== input.vehicle_type_id) throw bad_request("Slot Does Not Match The Vehicle Type", { slot_id: "Choose A Slot For This Vehicle Type" });
    } else {
      const found = query_one<{ id: number }>(
        `SELECT s.id FROM slots s JOIN areas a ON a.id = s.area_id JOIN levels l ON l.id = a.level_id
         WHERE s.status = 'available' AND a.vehicle_type_id = ? AND l.is_active = 1 AND (? IS NULL OR l.id = ?)
         ORDER BY l.level_number, a.id, s.code LIMIT 1`,
        input.vehicle_type_id,
        input.level_id ?? null,
        input.level_id ?? null,
      );
      if (!found) throw conflict("No Available Slot For This Vehicle Type", "no_slot");
      slot_id = found.id;
    }
    const ticket_id = run(
      "INSERT INTO tickets (plate_number, vehicle_type_id, slot_id, driver_name, contact_number, notes, entry_at, issued_by) VALUES (?,?,?,?,?,?,?,?)",
      plate, input.vehicle_type_id, slot_id, input.driver_name, input.contact_number, input.notes, new Date().toISOString(), user_id,
    ).id;
    const day = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    run("UPDATE tickets SET ticket_no = ? WHERE id = ?", `TKT-${day}-${String(ticket_id).padStart(6, "0")}`, ticket_id);
    run("UPDATE slots SET status = 'occupied', inaccessible_reason = NULL WHERE id = ?", slot_id);
    write_audit(user_id, "ticket_issued", "ticket", ticket_id, { plate, slot_id }, ip);
    return ticket_id;
  });
  return get_ticket(id);
}

export function list_tickets(status: string | null, q: string | null, limit: number, offset: number) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (status === "active" || status === "paid") {
    where.push("t.status = ?");
    params.push(status);
  }
  if (q) {
    where.push("(t.ticket_no LIKE ? OR t.plate_number LIKE ?)");
    params.push(`%${q}%`, `%${normalize_plate(q)}%`);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = query_one<{ n: number }>(`SELECT COUNT(*) n FROM tickets t ${clause}`, ...params)?.n ?? 0;
  const items = query_all(`${TICKET_SELECT} ${clause} ORDER BY t.id DESC LIMIT ? OFFSET ?`, ...params, limit, offset);
  return { items, total };
}

export function lookup_active_ticket(q: string) {
  const found = query_one<{ id: number }>(
    "SELECT id FROM tickets WHERE status = 'active' AND (ticket_no = ? OR plate_number = ?) LIMIT 1",
    q.trim().toUpperCase(),
    normalize_plate(q),
  );
  if (!found) throw not_found("Active Ticket");
  return get_ticket(found.id);
}

export function quote_ticket(ticket_id: number, is_lost: boolean, at = new Date().toISOString()) {
  const row = query_one<RateCard & { entry_at: string; status: string }>(
    `SELECT t.entry_at, t.status, vt.base_minutes, vt.base_fee_cents, vt.extra_hour_fee_cents, vt.daily_max_cents, vt.grace_minutes, vt.lost_ticket_fee_cents
     FROM tickets t JOIN vehicle_types vt ON vt.id = t.vehicle_type_id WHERE t.id = ?`,
    ticket_id,
  );
  if (!row) throw not_found("Ticket");
  if (row.status !== "active") throw conflict("Ticket Is Already Paid");
  const minutes = duration_minutes(row.entry_at, at);
  const fee = parking_fee(minutes, row);
  const lost_fee = is_lost ? row.lost_ticket_fee_cents : 0;
  return {
    ticket_id,
    entry_at: row.entry_at,
    exit_at: at,
    duration_minutes: minutes,
    parking_fee_cents: fee,
    lost_ticket_fee_cents: lost_fee,
    amount_cents: fee + lost_fee,
  };
}
