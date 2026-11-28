import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { invalid } from "../../core/errors/application_error.js";
import { require_user } from "../../core/middleware/authentication.js";
import { db } from "../../infrastructure/database/database_client.js";
import { parse_input } from "../../shared/utils/validation.js";
import { allocated_booths, get_total_booths } from "../events/events_service.js";

const settings_schema = z.object({
  total_booths: z.coerce.number({ error: "Total booths is required." }).int("Use a whole number.").min(0, "Use 0 or more.").max(1000, "Use 1000 or less."),
});

function settings_view() {
  const total = get_total_booths();
  const allocated = allocated_booths();
  return { total_booths: total, allocated_booths: allocated, free_booths: Math.max(total - allocated, 0) };
}

export async function settings_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/settings", async (request) => {
    require_user(request, "admin", "staff");
    return { settings: settings_view() };
  });

  app.put("/api/settings", async (request) => {
    require_user(request, "admin");
    const input = parse_input(settings_schema, request.body);
    const allocated = allocated_booths();
    if (input.total_booths < allocated) {
      throw invalid("Some fields need attention.", { total_booths: `${allocated} booths are already given to events.` });
    }
    db.prepare("UPDATE settings SET value = ? WHERE key = 'total_booths'").run(String(input.total_booths));
    return { settings: settings_view() };
  });
}
