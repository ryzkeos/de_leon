import { not_found } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import type { BoothRow, EntryRow, EventRow, TicketRow } from "../types/rows.js";

export function get_event(id: number): EventRow {
  const row = db.prepare("SELECT * FROM events WHERE id = ?").get(id) as EventRow | undefined;
  if (!row) throw not_found("Event not found.");
  return row;
}

export function get_booth(id: number): BoothRow {
  const row = db.prepare("SELECT * FROM booths WHERE id = ?").get(id) as BoothRow | undefined;
  if (!row) throw not_found("Booth not found.");
  return row;
}

export function get_ticket(id: number): TicketRow {
  const row = db.prepare("SELECT * FROM tickets WHERE id = ?").get(id) as TicketRow | undefined;
  if (!row) throw not_found("Ticket not found.");
  return row;
}

export function get_entry(id: number): EntryRow {
  const row = db.prepare("SELECT * FROM queue_entries WHERE id = ?").get(id) as EntryRow | undefined;
  if (!row) throw not_found("Queue item not found.");
  return row;
}
