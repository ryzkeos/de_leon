import { db } from "../../infrastructure/database/database_client.js";
import { now_iso } from "./time_utils.js";

export function log_activity(input: {
  event_id: number | null;
  ticket_id?: number | null;
  actor_user_id: number | null;
  action: string;
  detail?: string | null;
}): void {
  db.prepare(
    "INSERT INTO activity_log (event_id, ticket_id, actor_user_id, action, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(input.event_id, input.ticket_id ?? null, input.actor_user_id, input.action, input.detail ?? null, now_iso());
}
