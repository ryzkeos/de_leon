import { z } from "zod";
import { conflict, invalid } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import { BOOTH_HOLDING_EVENT_STATUSES, EVENT_TRANSITIONS, type EventStatus } from "../../shared/constants/domain.js";
import type { EventRow } from "../../shared/types/rows.js";
import { log_activity } from "../../shared/utils/activity_log.js";
import { get_event } from "../../shared/utils/lookups.js";
import { now_iso } from "../../shared/utils/time_utils.js";
import { optional_text, parse_input, text_field } from "../../shared/utils/validation.js";
import { sync_booths } from "../booths/booths_service.js";

const date_field = z
  .string({ error: "Date is required." })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD.")
  .refine((value) => !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()), "Enter a valid date.");

const time_field = z
  .string({ error: "Time is required." })
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use the format HH:MM.");

const optional_datetime = z
  .iso.datetime({ offset: true, error: "Enter a valid date and time." })
  .nullish()
  .transform((value) => value ?? null);

export const event_schema = z
  .object({
    code: z
      .string({ error: "Code is required." })
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{2,8}$/, "Code uses 2 to 8 letters or numbers."),
    title: text_field("Title", 3, 120),
    category: text_field("Category", 2, 40),
    description: optional_text("Description", 2000),
    venue: text_field("Venue", 2, 120),
    event_date: date_field,
    start_time: time_field,
    end_time: time_field,
    registration_opens_at: optional_datetime,
    registration_closes_at: optional_datetime,
    max_tickets: z.coerce.number({ error: "Max tickets is required." }).int("Use a whole number.").min(1, "Use at least 1.").max(100000, "Use 100000 or less."),
    booth_count: z.coerce.number({ error: "Booth count is required." }).int("Use a whole number.").min(0, "Use 0 or more.").max(200, "Use 200 or less."),
    claim_window_minutes: z.coerce.number({ error: "Claim window is required." }).int("Use a whole number.").min(1, "Use at least 1.").max(1440, "Use 1440 or less."),
    requires_waiver: z.coerce.boolean().default(false),
    waiver_text: optional_text("Waiver text", 4000),
  })
  .superRefine((value, ctx) => {
    if (value.end_time <= value.start_time) {
      ctx.addIssue({ code: "custom", path: ["end_time"], message: "End time must be after start time." });
    }
    if (
      value.registration_opens_at &&
      value.registration_closes_at &&
      value.registration_closes_at <= value.registration_opens_at
    ) {
      ctx.addIssue({ code: "custom", path: ["registration_closes_at"], message: "Closing must be after opening." });
    }
    if (value.requires_waiver && !value.waiver_text) {
      ctx.addIssue({ code: "custom", path: ["waiver_text"], message: "Waiver text is required." });
    }
  });

export type EventInput = z.output<typeof event_schema>;

export function get_total_booths(): number {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'total_booths'").get() as { value: string };
  return Number(row.value);
}

export function allocated_booths(exclude_event_id = 0): number {
  const marks = BOOTH_HOLDING_EVENT_STATUSES.map(() => "?").join(",");
  const row = db
    .prepare(`SELECT COALESCE(SUM(booth_count), 0) AS total FROM events WHERE id != ? AND status IN (${marks})`)
    .get(exclude_event_id, ...BOOTH_HOLDING_EVENT_STATUSES) as { total: number };
  return row.total;
}

function assert_booth_capacity(count: number, exclude_event_id: number): void {
  const total = get_total_booths();
  const free = total - allocated_booths(exclude_event_id);
  if (count > free) {
    throw invalid("Some fields need attention.", {
      booth_count: `Only ${Math.max(free, 0)} of ${total} booths are free.`,
    });
  }
}

function tickets_taken(event_id: number): number {
  const row = db
    .prepare("SELECT COUNT(*) AS c FROM tickets WHERE event_id = ? AND status NOT IN ('cancelled','expired')")
    .get(event_id) as { c: number };
  return row.c;
}

export function registration_state(event: EventRow, taken: number): string {
  if (event.status !== "open" && event.status !== "running") return "unavailable";
  const now = now_iso();
  if (event.registration_opens_at && now < event.registration_opens_at) return "not_open_yet";
  if (event.registration_closes_at && now > event.registration_closes_at) return "closed";
  if (taken >= event.max_tickets) return "full";
  return "open";
}

export function event_view(event: EventRow) {
  const taken = tickets_taken(event.id);
  return {
    ...event,
    requires_waiver: Boolean(event.requires_waiver),
    tickets_taken: taken,
    tickets_left: Math.max(event.max_tickets - taken, 0),
    registration_state: registration_state(event, taken),
  };
}

export function list_events(include_draft: boolean) {
  const rows = db
    .prepare(`SELECT * FROM events ${include_draft ? "" : "WHERE status != 'draft'"} ORDER BY event_date DESC, id DESC`)
    .all() as EventRow[];
  return rows.map(event_view);
}

export function create_event(body: unknown, user_id: number) {
  const input = parse_input(event_schema, body);
  const taken_code = db.prepare("SELECT id FROM events WHERE code = ?").get(input.code);
  if (taken_code) throw invalid("Some fields need attention.", { code: "This code is already used." });
  assert_booth_capacity(input.booth_count, 0);
  const now = now_iso();
  const run = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO events (code, title, category, description, venue, event_date, start_time, end_time,
           registration_opens_at, registration_closes_at, max_tickets, booth_count, claim_window_minutes,
           requires_waiver, waiver_text, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
      )
      .run(
        input.code, input.title, input.category, input.description, input.venue, input.event_date,
        input.start_time, input.end_time, input.registration_opens_at, input.registration_closes_at,
        input.max_tickets, input.booth_count, input.claim_window_minutes, input.requires_waiver ? 1 : 0,
        input.waiver_text, user_id, now, now,
      );
    const id = Number(result.lastInsertRowid);
    sync_booths(id, input.booth_count);
    log_activity({ event_id: id, actor_user_id: user_id, action: "event_created", detail: input.title });
    return id;
  });
  return event_view(get_event(run()));
}

export function update_event(id: number, body: unknown, user_id: number) {
  const current = get_event(id);
  if (current.status === "closed" || current.status === "cancelled") {
    throw conflict("Closed or cancelled events cannot be edited.");
  }
  const merged = {
    ...current,
    requires_waiver: Boolean(current.requires_waiver),
    ...(typeof body === "object" && body ? body : {}),
  };
  const input = parse_input(event_schema, merged);
  const taken = tickets_taken(id);
  if (input.code !== current.code) {
    if (taken > 0) throw invalid("Some fields need attention.", { code: "Code cannot change after tickets exist." });
    const used = db.prepare("SELECT id FROM events WHERE code = ? AND id != ?").get(input.code, id);
    if (used) throw invalid("Some fields need attention.", { code: "This code is already used." });
  }
  if (input.max_tickets < taken) {
    throw invalid("Some fields need attention.", { max_tickets: `${taken} tickets are already issued.` });
  }
  assert_booth_capacity(input.booth_count, id);
  db.transaction(() => {
    db.prepare(
      `UPDATE events SET code = ?, title = ?, category = ?, description = ?, venue = ?, event_date = ?, start_time = ?,
         end_time = ?, registration_opens_at = ?, registration_closes_at = ?, max_tickets = ?, booth_count = ?,
         claim_window_minutes = ?, requires_waiver = ?, waiver_text = ?, updated_at = ? WHERE id = ?`,
    ).run(
      input.code, input.title, input.category, input.description, input.venue, input.event_date, input.start_time,
      input.end_time, input.registration_opens_at, input.registration_closes_at, input.max_tickets,
      input.booth_count, input.claim_window_minutes, input.requires_waiver ? 1 : 0, input.waiver_text, now_iso(), id,
    );
    sync_booths(id, input.booth_count);
    log_activity({ event_id: id, actor_user_id: user_id, action: "event_updated" });
  })();
  return event_view(get_event(id));
}

export function change_event_status(id: number, next: EventStatus, user_id: number) {
  const event = get_event(id);
  if (!EVENT_TRANSITIONS[event.status].includes(next)) {
    throw conflict(`An event that is ${event.status} cannot move to ${next}.`);
  }
  const now = now_iso();
  db.transaction(() => {
    db.prepare("UPDATE events SET status = ?, updated_at = ? WHERE id = ?").run(next, now, id);
    if (next === "closed") {
      db.prepare("UPDATE queue_entries SET status = 'removed', completed_at = ? WHERE event_id = ? AND status IN ('waiting','serving')").run(now, id);
      db.prepare("UPDATE tickets SET status = 'expired', expired_at = ? WHERE event_id = ? AND status = 'finished'").run(now, id);
    }
    if (next === "cancelled") {
      db.prepare("UPDATE queue_entries SET status = 'removed', completed_at = ? WHERE event_id = ? AND status IN ('waiting','serving')").run(now, id);
      db.prepare("UPDATE tickets SET status = 'cancelled', cancelled_at = ? WHERE event_id = ? AND status IN ('issued','registered','joined','finished')").run(now, id);
    }
    log_activity({ event_id: id, actor_user_id: user_id, action: "event_status", detail: next });
  })();
  return event_view(get_event(id));
}

export function event_summary(id: number) {
  get_event(id);
  const tickets = db.prepare("SELECT status, COUNT(*) AS count FROM tickets WHERE event_id = ? GROUP BY status").all(id);
  const queue = db.prepare("SELECT status, COUNT(*) AS count FROM queue_entries WHERE event_id = ? GROUP BY status").all(id);
  return { tickets, queue };
}

export function list_activity(id: number, limit: number) {
  return db
    .prepare(
      `SELECT a.id, a.action, a.detail, a.created_at, a.ticket_id, t.number AS ticket_number,
              u.first_name AS actor_first_name, u.last_name AS actor_last_name
       FROM activity_log a
       LEFT JOIN tickets t ON t.id = a.ticket_id
       LEFT JOIN users u ON u.id = a.actor_user_id
       WHERE a.event_id = ? ORDER BY a.id DESC LIMIT ?`,
    )
    .all(id, limit);
}
