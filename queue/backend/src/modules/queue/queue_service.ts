import { conflict, forbidden } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import { SERVING_TIMEOUT_MINUTES } from "../../shared/constants/domain.js";
import type { BoothRow, EntryRow, SessionUser, TicketRow } from "../../shared/types/rows.js";
import { log_activity } from "../../shared/utils/activity_log.js";
import { get_booth, get_entry, get_event, get_ticket } from "../../shared/utils/lookups.js";
import { add_minutes, now_iso } from "../../shared/utils/time_utils.js";

export function pick_booth(event_id: number): number | null {
  const row = db
    .prepare(
      `SELECT b.id FROM booths b
       WHERE b.event_id = ? AND b.status = 'open'
       ORDER BY (SELECT COUNT(*) FROM queue_entries q WHERE q.booth_id = b.id AND q.status IN ('waiting','serving')) ASC,
                b.number ASC
       LIMIT 1`,
    )
    .get(event_id) as { id: number } | undefined;
  return row?.id ?? null;
}

export function distribute_unassigned(event_id: number): void {
  const rows = db
    .prepare("SELECT id FROM queue_entries WHERE event_id = ? AND booth_id IS NULL AND status = 'waiting' ORDER BY queue_number")
    .all(event_id) as { id: number }[];
  for (const row of rows) {
    const booth_id = pick_booth(event_id);
    if (booth_id === null) return;
    db.prepare("UPDATE queue_entries SET booth_id = ? WHERE id = ?").run(booth_id, row.id);
  }
}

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
        pick_booth(ticket.event_id),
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

export function queue_position(entry: EntryRow): { ahead: number } {
  const serving = entry.booth_id
    ? (db.prepare("SELECT COUNT(*) AS c FROM queue_entries WHERE booth_id = ? AND status = 'serving' AND id != ?").get(entry.booth_id, entry.id) as { c: number }).c
    : 0;
  const waiting = db
    .prepare(
      `SELECT COUNT(*) AS c FROM queue_entries
       WHERE event_id = ? AND status = 'waiting' AND queue_number < ? AND ((booth_id IS ?) )`,
    )
    .get(entry.event_id, entry.queue_number, entry.booth_id) as { c: number };
  return { ahead: waiting.c + serving };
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
      .prepare("SELECT * FROM queue_entries WHERE booth_id = ? AND status = 'waiting' ORDER BY queue_number LIMIT 1")
      .get(booth_id) as EntryRow | undefined;
    if (!next) throw conflict("No tickets are waiting at this booth.");
    db.prepare("UPDATE queue_entries SET status = 'serving', called_at = ? WHERE id = ?").run(now_iso(), next.id);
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
  if (user.role !== "admin") throw forbidden("Only an admin can change tickets without a booth.");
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
  const entry = enqueue_ticket(ticket, user.id);
  return entry_detail(entry.id);
}
