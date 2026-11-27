import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { require_user } from "../../core/middleware/authentication.js";
import { get_event } from "../../shared/utils/lookups.js";
import { id_param, parse_input } from "../../shared/utils/validation.js";
import { call_next, close_entry, complete_entry, list_active_queue, requeue_ticket } from "./queue_service.js";

const params_schema = z.object({ id: id_param });
const list_schema = z.object({ booth_id: id_param.optional() });

export async function queue_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/events/:id/queue", async (request) => {
    require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    const { booth_id } = parse_input(list_schema, request.query);
    get_event(id);
    return { queue: list_active_queue(id, booth_id) };
  });

  app.post("/api/booths/:id/call_next", async (request) => {
    const user = require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    return { entry: call_next(id, user) };
  });

  app.post("/api/queue/:id/complete", async (request) => {
    const user = require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    return complete_entry(id, user);
  });

  app.post("/api/queue/:id/skip", async (request) => {
    const user = require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    return close_entry(id, user, "skipped");
  });

  app.post("/api/queue/:id/remove", async (request) => {
    const user = require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    return close_entry(id, user, "removed");
  });

  app.post("/api/tickets/:id/requeue", async (request) => {
    const user = require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    return { entry: requeue_ticket(id, user) };
  });
}
