import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { invalid, not_found } from "../../core/errors/application_error.js";
import { require_user } from "../../core/middleware/authentication.js";
import { db } from "../../infrastructure/database/database_client.js";
import { now_iso } from "../../shared/utils/time_utils.js";
import { id_param, parse_input } from "../../shared/utils/validation.js";

const MAX_AVATAR_BYTES = 400 * 1024;

const upload_schema = z.object({
  image: z.string({ error: "Choose a photo." }).min(1, "Choose a photo.").max(700_000, "The photo is too large."),
});

function detect_type(bytes: Buffer): string | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.length > 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

export async function avatar_routes(app: FastifyInstance): Promise<void> {
  app.put("/api/profile/avatar", async (request) => {
    const user = require_user(request);
    const { image } = parse_input(upload_schema, request.body);
    const match = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(image);
    if (!match || !match[1]) throw invalid("Some fields need attention.", { image: "Use a JPG, PNG, or WEBP photo." });
    const bytes = Buffer.from(match[1], "base64");
    const type = detect_type(bytes);
    if (!type) throw invalid("Some fields need attention.", { image: "Use a JPG, PNG, or WEBP photo." });
    if (bytes.length > MAX_AVATAR_BYTES) throw invalid("Some fields need attention.", { image: "The photo is too large." });
    db.prepare("UPDATE users SET avatar_data = ?, avatar_type = ?, avatar_version = avatar_version + 1, updated_at = ? WHERE id = ?").run(bytes, type, now_iso(), user.id);
    const row = db.prepare("SELECT avatar_version FROM users WHERE id = ?").get(user.id) as { avatar_version: number };
    return { avatar_version: row.avatar_version };
  });

  app.delete("/api/profile/avatar", async (request) => {
    const user = require_user(request);
    db.prepare("UPDATE users SET avatar_data = NULL, avatar_type = NULL, avatar_version = avatar_version + 1, updated_at = ? WHERE id = ?").run(now_iso(), user.id);
    const row = db.prepare("SELECT avatar_version FROM users WHERE id = ?").get(user.id) as { avatar_version: number };
    return { avatar_version: row.avatar_version };
  });

  app.get("/api/users/:id/avatar", async (request, reply) => {
    require_user(request);
    const { id } = parse_input(z.object({ id: id_param }), request.params);
    const row = db.prepare("SELECT avatar_data, avatar_type FROM users WHERE id = ?").get(id) as
      | { avatar_data: Buffer | null; avatar_type: string | null }
      | undefined;
    if (!row || !row.avatar_data || !row.avatar_type) throw not_found("No photo.");
    reply.header("Content-Type", row.avatar_type);
    reply.header("Cache-Control", "private, max-age=31536000, immutable");
    reply.header("X-Content-Type-Options", "nosniff");
    return reply.send(row.avatar_data);
  });
}
