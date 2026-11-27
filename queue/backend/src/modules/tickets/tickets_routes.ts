import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { require_user } from "../../core/middleware/authentication.js";
import { TICKET_STATUSES } from "../../shared/constants/domain.js";
import { id_param, parse_input } from "../../shared/utils/validation.js";
import {
  cancel_ticket,
  check_in,
  complete_registration,
  get_ticket_for,
  issue_ticket,
  list_my_tickets,
  mark_finished,
  search_tickets,
} from "./tickets_service.js";

const params_schema = z.object({ id: id_param });
const issue_schema = z.object({ event_id: id_param });
const register_schema = z.object({ accept_waiver: z.boolean().default(false) });
const search_schema = z.object({
  event_id: id_param.optional(),
  status: z.enum(TICKET_STATUSES).optional(),
  q: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

export async function tickets_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/tickets/mine", async (request) => {
    const user = require_user(request);
    return { tickets: list_my_tickets(user.id) };
  });

  app.get("/api/tickets", async (request) => {
    require_user(request, "admin", "staff");
    return search_tickets(parse_input(search_schema, request.query));
  });

  app.get("/api/tickets/:id", async (request) => {
    const user = require_user(request);
    const { id } = parse_input(params_schema, request.params);
    return { ticket: get_ticket_for(user, id) };
  });

  app.post("/api/tickets", async (request, reply) => {
    const user = require_user(request);
    const { event_id } = parse_input(issue_schema, request.body);
    reply.code(201);
    return { ticket: issue_ticket(user, event_id) };
  });

  app.post("/api/tickets/:id/complete_registration", async (request) => {
    const user = require_user(request);
    const { id } = parse_input(params_schema, request.params);
    const { accept_waiver } = parse_input(register_schema, request.body);
    return { ticket: complete_registration(id, user, accept_waiver) };
  });

  app.post("/api/tickets/:id/check_in", async (request) => {
    const user = require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    return { ticket: check_in(id, user) };
  });

  app.post("/api/tickets/:id/finish", async (request) => {
    const user = require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    return { ticket: mark_finished(id, user) };
  });

  app.post("/api/tickets/:id/cancel", async (request) => {
    const user = require_user(request);
    const { id } = parse_input(params_schema, request.params);
    return { ticket: cancel_ticket(id, user) };
  });
}
