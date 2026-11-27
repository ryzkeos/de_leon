import type { FastifyInstance } from "fastify";
import { require_user } from "../../core/middleware/authentication.js";
import { load_profile, save_profile } from "./profile_service.js";

export async function profile_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/profile", async (request) => {
    const user = require_user(request);
    return { profile: load_profile(user.id) };
  });

  app.put("/api/profile", async (request) => {
    const user = require_user(request);
    return { profile: save_profile(user.id, request.body) };
  });
}
