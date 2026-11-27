import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { require_user } from "../../core/middleware/authentication.js";
import { BOOTH_STATUSES } from "../../shared/constants/domain.js";
import { id_param, parse_input, text_field } from "../../shared/utils/validation.js";
import { set_booth_status, update_booth } from "./booths_service.js";

const params_schema = z.object({ id: id_param });
const update_schema = z.object({
  name: text_field("Name", 1, 40).optional(),
  staff_user_id: z.number({ error: "Pick a staff user." }).int().positive().nullable().optional(),
});
const status_schema = z.object({ status: z.enum(BOOTH_STATUSES, { error: "Pick open or closed." }) });

export async function booths_routes(app: FastifyInstance): Promise<void> {
  app.patch("/api/booths/:id", async (request) => {
    require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    return { booth: update_booth(id, parse_input(update_schema, request.body)) };
  });

  app.post("/api/booths/:id/status", async (request) => {
    const user = require_user(request, "admin", "staff");
    const { id } = parse_input(params_schema, request.params);
    const { status } = parse_input(status_schema, request.body);
    return { booth: set_booth_status(id, status, user) };
  });
}
