import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { require_user } from "../../core/middleware/authentication.js";
import { EVENT_STATUSES } from "../../shared/constants/domain.js";
import { get_event } from "../../shared/utils/lookups.js";
import { id_param, parse_input } from "../../shared/utils/validation.js";
import { list_booths } from "../booths/booths_service.js";
import {
  change_event_status,
  create_event,
  event_summary,
  event_view,
  list_activity,
  list_events,
  update_event,
} from "./events_service.js";

const params_schema = z.object({ id: id_param });
const status_schema = z.object({ status: z.enum(EVENT_STATUSES, { error: "Pick a valid status." }) });

export async function events_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/events", async (request) => {
    const is_admin = request.user?.role === "admin";
    return { events: list_events(is_admin) };
  });

  app.get("/api/events/:id", async (request) => {
    const { id } = parse_input(params_schema, request.params);
    const event = get_event(id);
    if (event.status === "draft") require_user(request, "admin");
    return { event: event_view(event) };
  });

  app.post("/api/events", async (request, reply) => {
    const user = require_user(request, "admin");
    reply.code(201);
    return { event: create_event(request.body, user.id) };
  });

  app.patch("/api/events/:id", async (request) => {
    const user = require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    return { event: update_event(id, request.body, user.id) };
  });

  app.post("/api/events/:id/status", async (request) => {
    const user = require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    const { status } = parse_input(status_schema, request.body);
    return { event: change_event_status(id, status, user.id) };
  });

  app.get("/api/events/:id/summary", async (request) => {
    require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    return event_summary(id);
  });

  app.get("/api/events/:id/booths", async (request) => {
    require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    get_event(id);
    return { booths: list_booths(id) };
  });

  app.get("/api/events/:id/activity", async (request) => {
    require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    return { activity: list_activity(id, 100) };
  });
}
