import { conflict, forbidden, invalid } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import type { EntryRow, SessionUser, TicketRow } from "../../shared/types/rows.js";
import { log_activity } from "../../shared/utils/activity_log.js";
import { get_event, get_ticket } from "../../shared/utils/lookups.js";
import { now_iso, pad_number } from "../../shared/utils/time_utils.js";
import { registration_state } from "../events/events_service.js";
import { load_profile } from "../profile/profile_service.js";
import { enqueue_ticket, queue_position, sweep_expired } from "../queue/queue_service.js";

const REGISTRATION_MESSAGES: Record<string, string> = {
  unavailable: "Registration is not available for this event.",
  not_open_yet: "Registration has not opened yet.",
  closed: "Registration is closed.",
  full: "All tickets are taken.",
};

export function ticket_view(ticket: TicketRow) {
  const event = db.prepare("SELECT title, code, venue, event_date, start_time, status FROM events WHERE id = ?").get(ticket.event_id) as Record<string, unknown>;
  const owner = db.prepare("SELECT first_name, last_name, email, phone FROM users WHERE id = ?").get(ticket.user_id) as Record<string, unknown>;
  const entry = db
    .prepare("SELECT * FROM queue_entries WHERE ticket_id = ? ORDER BY id DESC LIMIT 1")
    .get(ticket.id) as EntryRow | undefined;
  let queue = null;
  if (entry) {
    const booth = entry.booth_id
      ? (db.prepare("SELECT number, name, status FROM booths WHERE id = ?").get(entry.booth_id) as { number: number; name: string; status: string } | undefined)
      : undefined;
    const waiting = entry.status === "waiting";
    const position = waiting ? queue_position(entry) : { ahead: 0, wait_minutes: 0 };
    queue = {
      entry_id: entry.id,
      status: entry.status,
      queue_number: entry.queue_number,
      booth_id: entry.booth_id,
      booth_number: booth?.number ?? null,
      booth_name: booth?.name ?? null,
      queued_at: entry.queued_at,
      called_at: entry.called_at,
      expires_at: entry.expires_at,
      ahead: waiting ? position.ahead : 0,
      wait_minutes: waiting ? position.wait_minutes : null,
    };
  }
  return { ...ticket, event, owner, queue };
}

function assert_owner_or_staff(user: SessionUser, ticket: TicketRow): void {
  if (user.role === "participant" && ticket.user_id !== user.id) throw forbidden("This ticket belongs to another person.");
}

export function issue_ticket(user: SessionUser, event_id: number) {
  if (user.role !== "participant") throw forbidden("Only participants can register for events.");
  const event = get_event(event_id);
  const taken = (db.prepare("SELECT COUNT(*) AS c FROM tickets WHERE event_id = ? AND status NOT IN ('cancelled','expired')").get(event_id) as { c: number }).c;
  const state = registration_state(event, taken);
  if (state !== "open") throw conflict(REGISTRATION_MESSAGES[state] ?? "Registration is not available.");
  if (!load_profile(user.id).profile_complete) {
    throw invalid("Complete your profile before registering.", { profile: "Complete your profile first." });
  }
  const existing = db
    .prepare("SELECT id FROM tickets WHERE event_id = ? AND user_id = ? AND status NOT IN ('cancelled','expired')")
    .get(event_id, user.id);
  if (existing) throw conflict("You already have a ticket for this event.");
  const run = db.transaction(() => {
    const next = db.prepare("SELECT COALESCE(MAX(seq), 0) + 1 AS value FROM tickets WHERE event_id = ?").get(event_id) as { value: number };
    const result = db
      .prepare("INSERT INTO tickets (event_id, user_id, number, seq, status, created_at) VALUES (?, ?, ?, ?, 'issued', ?)")
      .run(event_id, user.id, `${event.code}-${pad_number(next.value, 4)}`, next.value, now_iso());
    const id = Number(result.lastInsertRowid);
    log_activity({ event_id, ticket_id: id, actor_user_id: user.id, action: "ticket_issued" });
    return id;
  });
  return ticket_view(get_ticket(run()));
}

export function complete_registration(ticket_id: number, user: SessionUser, accept_waiver: boolean) {
  const ticket = get_ticket(ticket_id);
  assert_owner_or_staff(user, ticket);
  if (ticket.status !== "issued") throw conflict("Registration is already finished for this ticket.");
  const event = get_event(ticket.event_id);
  if (event.status !== "open" && event.status !== "running") throw conflict("Registration is not available for this event.");
  if (event.requires_waiver && !accept_waiver) {
    throw invalid("Some fields need attention.", { accept_waiver: "Accept the waiver to continue." });
  }
  const now = now_iso();
  db.prepare("UPDATE tickets SET status = 'registered', registered_at = ?, waiver_accepted_at = ? WHERE id = ?").run(
    now,
    event.requires_waiver ? now : null,
    ticket_id,
  );
  log_activity({ event_id: ticket.event_id, ticket_id, actor_user_id: user.id, action: "registration_finished" });
  return ticket_view(get_ticket(ticket_id));
}

export function check_in(ticket_id: number, user: SessionUser) {
  const ticket = get_ticket(ticket_id);
  assert_owner_or_staff(user, ticket);
  if (ticket.status !== "registered") throw conflict("Only registered tickets can join the event.");
  if (get_event(ticket.event_id).status !== "running") throw conflict("The event is not running.");
  db.prepare("UPDATE tickets SET status = 'joined', joined_at = ? WHERE id = ?").run(now_iso(), ticket_id);
  log_activity({ event_id: ticket.event_id, ticket_id, actor_user_id: user.id, action: "ticket_joined" });
  return ticket_view(get_ticket(ticket_id));
}

export function mark_finished(ticket_id: number, user: SessionUser) {
  const ticket = get_ticket(ticket_id);
  if (ticket.status !== "joined") throw conflict("Only joined tickets can be finished.");
  const event = get_event(ticket.event_id);
  if (event.status !== "running" && event.status !== "finished") throw conflict("The event is not running.");
  db.transaction(() => {
    db.prepare("UPDATE tickets SET status = 'finished', finished_at = ? WHERE id = ?").run(now_iso(), ticket_id);
    log_activity({ event_id: ticket.event_id, ticket_id, actor_user_id: user.id, action: "ticket_finished" });
    enqueue_ticket(get_ticket(ticket_id), user.id);
  })();
  return ticket_view(get_ticket(ticket_id));
}

export function cancel_ticket(ticket_id: number, user: SessionUser) {
  const ticket = get_ticket(ticket_id);
  assert_owner_or_staff(user, ticket);
  const allowed = user.role === "participant" ? ["issued", "registered", "joined"] : ["issued", "registered", "joined", "finished"];
  if (!allowed.includes(ticket.status)) throw conflict("This ticket can no longer be cancelled.");
  const now = now_iso();
  db.transaction(() => {
    db.prepare("UPDATE tickets SET status = 'cancelled', cancelled_at = ? WHERE id = ?").run(now, ticket_id);
    db.prepare("UPDATE queue_entries SET status = 'removed', completed_at = ? WHERE ticket_id = ? AND status IN ('waiting','serving')").run(now, ticket_id);
    log_activity({ event_id: ticket.event_id, ticket_id, actor_user_id: user.id, action: "ticket_cancelled" });
  })();
  return ticket_view(get_ticket(ticket_id));
}

export function get_ticket_for(user: SessionUser, ticket_id: number) {
  sweep_expired();
  const ticket = get_ticket(ticket_id);
  assert_owner_or_staff(user, ticket);
  return ticket_view(ticket);
}

export function list_my_tickets(user_id: number) {
  sweep_expired();
  const rows = db.prepare("SELECT * FROM tickets WHERE user_id = ? ORDER BY id DESC").all(user_id) as TicketRow[];
  return rows.map(ticket_view);
}

export function search_tickets(filters: { event_id?: number; status?: string; q?: string; limit: number; offset: number }) {
  sweep_expired();
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (filters.event_id) {
    where.push("t.event_id = ?");
    params.push(filters.event_id);
  }
  if (filters.status) {
    where.push("t.status = ?");
    params.push(filters.status);
  }
  if (filters.q) {
    where.push("(t.number LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)");
    const like = `%${filters.q}%`;
    params.push(like, like, like, like);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const base = `FROM tickets t JOIN users u ON u.id = t.user_id ${clause}`;
  const total = (db.prepare(`SELECT COUNT(*) AS c ${base}`).get(...params) as { c: number }).c;
  const rows = db
    .prepare(`SELECT t.* ${base} ORDER BY t.id DESC LIMIT ? OFFSET ?`)
    .all(...params, filters.limit, filters.offset) as TicketRow[];
  return { total, tickets: rows.map(ticket_view) };
}
