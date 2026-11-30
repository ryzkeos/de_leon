import { conflict, forbidden } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import { SERVING_TIMEOUT_MINUTES } from "../../shared/constants/domain.js";
import type { BoothRow, EntryRow, SessionUser, TicketRow } from "../../shared/types/rows.js";
import { log_activity } from "../../shared/utils/activity_log.js";
import { get_booth, get_entry, get_event, get_ticket } from "../../shared/utils/lookups.js";
import { add_minutes, now_iso } from "../../shared/utils/time_utils.js";

export function enqueue_ticket(ticket: TicketRow, actor_id: number | null): EntryRow {
  const event = get_event(ticket.event_id);
  const run = db.transaction(() => {
    const next = db
      .prepare("SELECT COALESCE(MAX(queue_number), 0) + 1 AS value FROM queue_entries WHERE event_id = ?")
      .get(ticket.event_id) as { value: number };
    const queued_at = now_iso();
    const result = db
      .prepare(
        `INSERT INTO queue_entries (event_id, ticket_id, booth_id, queue_number, status, queued_at, expires_at)
         VALUES (?, ?, ?, ?, 'waiting', ?, ?)`,
      )
      .run(
        ticket.event_id,
        ticket.id,
        null,
        next.value,
        queued_at,
        add_minutes(queued_at, event.claim_window_minutes),
      );
    log_activity({
      event_id: ticket.event_id,
      ticket_id: ticket.id,
      actor_user_id: actor_id,
      action: "ticket_queued",
      detail: `queue number ${next.value}`,
    });
    return get_entry(Number(result.lastInsertRowid));
  });
  return run();
}

export function sweep_expired(): number {
  const now = now_iso();
  const serving_cutoff = add_minutes(now, -SERVING_TIMEOUT_MINUTES);
  const run = db.transaction(() => {
    const rows = db
      .prepare(
        `SELECT id, event_id, ticket_id FROM queue_entries
         WHERE (status = 'waiting' AND expires_at <= ?) OR (status = 'serving' AND called_at <= ?)`,
      )
      .all(now, serving_cutoff) as { id: number; event_id: number; ticket_id: number }[];
    for (const row of rows) {
      db.prepare("UPDATE queue_entries SET status = 'expired', completed_at = ? WHERE id = ?").run(now, row.id);
      db.prepare("UPDATE tickets SET status = 'expired', expired_at = ? WHERE id = ? AND status = 'finished'").run(
        now,
        row.ticket_id,
      );
      log_activity({ event_id: row.event_id, ticket_id: row.ticket_id, actor_user_id: null, action: "ticket_expired" });
    }
    return rows.length;
  });
  return run();
}

export function assert_booth_access(user: SessionUser, booth: BoothRow): void {
  if (user.role === "admin") return;
  if (user.role === "staff" && booth.staff_user_id === user.id) return;
  throw forbidden("This booth is not assigned to you.");
}

export function average_service_minutes(event_id: number): number {
  const row = db
    .prepare(
      `SELECT AVG((julianday(completed_at) - julianday(called_at)) * 1440) AS minutes FROM (
         SELECT completed_at, called_at FROM queue_entries
         WHERE event_id = ? AND status = 'claimed' AND called_at IS NOT NULL AND completed_at IS NOT NULL
         ORDER BY id DESC LIMIT 20)`,
    )
    .get(event_id) as { minutes: number | null };
  if (row.minutes === null || row.minutes < 0.5) return 3;
  return Math.min(row.minutes, 30);
}

export function queue_position(entry: EntryRow): { ahead: number; wait_minutes: number } {
  const waiting = db
    .prepare("SELECT COUNT(*) AS c FROM queue_entries WHERE event_id = ? AND status = 'waiting' AND queue_number < ?")
    .get(entry.event_id, entry.queue_number) as { c: number };
  const open_booths = (db.prepare("SELECT COUNT(*) AS c FROM booths WHERE event_id = ? AND status = 'open'").get(entry.event_id) as { c: number }).c;
  const lanes = Math.max(open_booths, 1);
  const minutes = Math.ceil(((waiting.c + 1) * average_service_minutes(entry.event_id)) / lanes);
  return { ahead: waiting.c, wait_minutes: Math.max(minutes, 1) };
}

export function entry_detail(entry_id: number) {
  return db
    .prepare(
      `SELECT q.id, q.event_id, q.ticket_id, q.booth_id, q.queue_number, q.status, q.queued_at, q.called_at, q.expires_at,
              t.number AS ticket_number, b.number AS booth_number, b.name AS booth_name,
              u.first_name, u.last_name
       FROM queue_entries q
       JOIN tickets t ON t.id = q.ticket_id
       JOIN users u ON u.id = t.user_id
       LEFT JOIN booths b ON b.id = q.booth_id
       WHERE q.id = ?`,
    )
    .get(entry_id);
}

export function list_active_queue(event_id: number, booth_id?: number) {
  sweep_expired();
  const params: number[] = [event_id];
  let extra = "";
  if (booth_id) {
    extra = " AND q.booth_id = ?";
    params.push(booth_id);
  }
  return db
    .prepare(
      `SELECT q.id, q.ticket_id, q.booth_id, q.queue_number, q.status, q.queued_at, q.called_at, q.expires_at,
              t.number AS ticket_number, b.number AS booth_number, b.name AS booth_name,
              u.first_name, u.last_name
       FROM queue_entries q
       JOIN tickets t ON t.id = q.ticket_id
       JOIN users u ON u.id = t.user_id
       LEFT JOIN booths b ON b.id = q.booth_id
       WHERE q.event_id = ? AND q.status IN ('waiting','serving')${extra}
       ORDER BY CASE q.status WHEN 'serving' THEN 0 ELSE 1 END, q.queue_number`,
    )
    .all(...params);
}

export function call_next(booth_id: number, user: SessionUser) {
  sweep_expired();
  const booth = get_booth(booth_id);
  assert_booth_access(user, booth);
  if (booth.status !== "open") throw conflict("Open the booth before calling tickets.");
  const run = db.transaction(() => {
    const serving = db.prepare("SELECT id FROM queue_entries WHERE booth_id = ? AND status = 'serving'").get(booth_id);
    if (serving) throw conflict("Finish the current ticket first.");
    const next = db
      .prepare("SELECT * FROM queue_entries WHERE event_id = ? AND status = 'waiting' ORDER BY queue_number LIMIT 1")
      .get(booth.event_id) as EntryRow | undefined;
    if (!next) throw conflict("Nobody is waiting in line.");
    db.prepare("UPDATE queue_entries SET booth_id = ?, status = 'serving', called_at = ? WHERE id = ?").run(booth_id, now_iso(), next.id);
    log_activity({
      event_id: next.event_id,
      ticket_id: next.ticket_id,
      actor_user_id: user.id,
      action: "ticket_called",
      detail: `booth ${booth.number}`,
    });
    return next.id;
  });
  return entry_detail(run());
}

function load_entry_for_action(entry_id: number, user: SessionUser): { entry: EntryRow; booth: BoothRow | null } {
  const entry = get_entry(entry_id);
  if (entry.status !== "waiting" && entry.status !== "serving") throw conflict("This ticket is no longer in the queue.");
  if (entry.booth_id) {
    const booth = get_booth(entry.booth_id);
    assert_booth_access(user, booth);
    return { entry, booth };
  }
  return { entry, booth: null };
}

export function complete_entry(entry_id: number, user: SessionUser) {
  const { entry } = load_entry_for_action(entry_id, user);
  if (entry.status !== "serving") throw conflict("Call the ticket before marking it claimed.");
  const now = now_iso();
  db.transaction(() => {
    db.prepare("UPDATE queue_entries SET status = 'claimed', completed_at = ? WHERE id = ?").run(now, entry.id);
    db.prepare("UPDATE tickets SET status = 'claimed', claimed_at = ? WHERE id = ?").run(now, entry.ticket_id);
    log_activity({ event_id: entry.event_id, ticket_id: entry.ticket_id, actor_user_id: user.id, action: "ticket_claimed" });
  })();
  return { ok: true };
}

export function close_entry(entry_id: number, user: SessionUser, next_status: "skipped" | "removed") {
  const { entry } = load_entry_for_action(entry_id, user);
  db.transaction(() => {
    db.prepare("UPDATE queue_entries SET status = ?, completed_at = ? WHERE id = ?").run(next_status, now_iso(), entry.id);
    log_activity({
      event_id: entry.event_id,
      ticket_id: entry.ticket_id,
      actor_user_id: user.id,
      action: next_status === "skipped" ? "ticket_skipped" : "ticket_removed",
    });
  })();
  return { ok: true };
}

export function requeue_ticket(ticket_id: number, user: SessionUser) {
  sweep_expired();
  const ticket = get_ticket(ticket_id);
  if (ticket.status !== "finished") throw conflict("Only finished tickets can join the queue again.");
  const active = db
    .prepare("SELECT id FROM queue_entries WHERE ticket_id = ? AND status IN ('waiting','serving')")
    .get(ticket_id);
  if (active) throw conflict("This ticket is already in the queue.");
  const previous = db
    .prepare("SELECT * FROM queue_entries WHERE ticket_id = ? AND status IN ('skipped','removed') ORDER BY id DESC LIMIT 1")
    .get(ticket_id) as EntryRow | undefined;
  if (!previous) return entry_detail(enqueue_ticket(ticket, user.id).id);
  const event = get_event(ticket.event_id);
  db.transaction(() => {
    db.prepare("UPDATE queue_entries SET status = 'waiting', booth_id = NULL, called_at = NULL, completed_at = NULL, expires_at = ? WHERE id = ?").run(
      add_minutes(now_iso(), event.claim_window_minutes),
      previous.id,
    );
    log_activity({ event_id: ticket.event_id, ticket_id, actor_user_id: user.id, action: "ticket_requeued", detail: `queue number ${previous.queue_number}` });
  })();
  return entry_detail(previous.id);
}
