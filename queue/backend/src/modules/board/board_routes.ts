import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../../infrastructure/database/database_client.js";
import { get_event } from "../../shared/utils/lookups.js";
import { id_param, parse_input } from "../../shared/utils/validation.js";
import { sweep_expired } from "../queue/queue_service.js";

const params_schema = z.object({ id: id_param });

export async function board_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/board/events", async () => {
    const events = db
      .prepare("SELECT id, code, title, status FROM events WHERE status IN ('running','finished') ORDER BY event_date DESC, id DESC")
      .all();
    return { events };
  });

  app.get("/api/board/:id", async (request) => {
    const { id } = parse_input(params_schema, request.params);
    const event = get_event(id);
    if (event.status === "draft") return { event: null, booths: [] };
    sweep_expired();
    const booths = db
      .prepare(
        `SELECT b.id, b.number, b.name, b.status,
                (SELECT q.queue_number FROM queue_entries q WHERE q.booth_id = b.id AND q.status = 'serving') AS now_serving,
                (SELECT COUNT(*) FROM queue_entries q WHERE q.booth_id = b.id AND q.status = 'waiting') AS waiting_count
         FROM booths b WHERE b.event_id = ? ORDER BY b.number`,
      )
      .all(id) as { id: number; [key: string]: unknown }[];
    const next_stmt = db.prepare(
      `SELECT q.queue_number AS number FROM queue_entries q
       WHERE q.booth_id = ? AND q.status = 'waiting' ORDER BY q.queue_number LIMIT 5`,
    );
    const unassigned = (db
      .prepare("SELECT COUNT(*) AS c FROM queue_entries WHERE event_id = ? AND booth_id IS NULL AND status = 'waiting'")
      .get(id) as { c: number }).c;
    const served = (db.prepare("SELECT COUNT(*) AS c FROM queue_entries WHERE event_id = ? AND status = 'claimed'").get(id) as { c: number }).c;
    return {
      event: { id: event.id, code: event.code, title: event.title, status: event.status },
      served_count: served,
      booths: booths.map((booth) => ({
        ...booth,
        next_up: (next_stmt.all(booth.id) as { number: number }[]).map((row) => row.number),
      })),
      unassigned_count: unassigned,
    };
  });
}
