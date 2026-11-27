import { conflict, invalid } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import type { BoothRow, SessionUser } from "../../shared/types/rows.js";
import { log_activity } from "../../shared/utils/activity_log.js";
import { get_booth } from "../../shared/utils/lookups.js";
import { assert_booth_access, distribute_unassigned } from "../queue/queue_service.js";

export function sync_booths(event_id: number, count: number): void {
  const existing = db.prepare("SELECT * FROM booths WHERE event_id = ? ORDER BY number").all(event_id) as BoothRow[];
  for (let number = existing.length + 1; number <= count; number += 1) {
    db.prepare("INSERT INTO booths (event_id, number, name, status) VALUES (?, ?, ?, 'open')").run(
      event_id,
      number,
      `Booth ${number}`,
    );
  }
  for (const booth of existing.filter((item) => item.number > count)) {
    const used = db.prepare("SELECT id FROM queue_entries WHERE booth_id = ? LIMIT 1").get(booth.id);
    if (used) throw conflict(`Booth ${booth.number} has queue history. Close it instead of removing it.`);
    db.prepare("DELETE FROM booths WHERE id = ?").run(booth.id);
  }
  distribute_unassigned(event_id);
}

export function list_booths(event_id: number) {
  return db
    .prepare(
      `SELECT b.id, b.event_id, b.number, b.name, b.status, b.staff_user_id,
              u.first_name AS staff_first_name, u.last_name AS staff_last_name,
              (SELECT COUNT(*) FROM queue_entries q WHERE q.booth_id = b.id AND q.status = 'waiting') AS waiting_count,
              (SELECT t.number FROM queue_entries q JOIN tickets t ON t.id = q.ticket_id
                 WHERE q.booth_id = b.id AND q.status = 'serving') AS serving_ticket_number
       FROM booths b LEFT JOIN users u ON u.id = b.staff_user_id
       WHERE b.event_id = ? ORDER BY b.number`,
    )
    .all(event_id);
}

export function update_booth(booth_id: number, input: { name?: string; staff_user_id?: number | null }) {
  const booth = get_booth(booth_id);
  let staff_user_id = booth.staff_user_id;
  if (input.staff_user_id !== undefined) {
    if (input.staff_user_id !== null) {
      const staff = db
        .prepare("SELECT id FROM users WHERE id = ? AND role = 'staff' AND active = 1")
        .get(input.staff_user_id);
      if (!staff) throw invalid("Some fields need attention.", { staff_user_id: "Pick an active staff user." });
    }
    staff_user_id = input.staff_user_id;
  }
  db.prepare("UPDATE booths SET name = ?, staff_user_id = ? WHERE id = ?").run(
    input.name ?? booth.name,
    staff_user_id,
    booth_id,
  );
  return get_booth(booth_id);
}

export function set_booth_status(booth_id: number, status: "open" | "closed", user: SessionUser) {
  const booth = get_booth(booth_id);
  assert_booth_access(user, booth);
  if (booth.status === status) return booth;
  db.transaction(() => {
    if (status === "closed") {
      const serving = db.prepare("SELECT id FROM queue_entries WHERE booth_id = ? AND status = 'serving'").get(booth_id);
      if (serving) throw conflict("Finish the current ticket before closing this booth.");
      db.prepare("UPDATE booths SET status = 'closed' WHERE id = ?").run(booth_id);
      db.prepare("UPDATE queue_entries SET booth_id = NULL WHERE booth_id = ? AND status = 'waiting'").run(booth_id);
    } else {
      db.prepare("UPDATE booths SET status = 'open' WHERE id = ?").run(booth_id);
    }
    distribute_unassigned(booth.event_id);
    log_activity({
      event_id: booth.event_id,
      actor_user_id: user.id,
      action: status === "open" ? "booth_opened" : "booth_closed",
      detail: `booth ${booth.number}`,
    });
  })();
  return get_booth(booth_id);
}
