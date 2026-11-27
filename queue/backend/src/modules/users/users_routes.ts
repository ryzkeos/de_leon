import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { conflict, invalid, not_found } from "../../core/errors/application_error.js";
import { destroy_user_sessions, require_user } from "../../core/middleware/authentication.js";
import { hash_password } from "../../core/security/password.js";
import { db } from "../../infrastructure/database/database_client.js";
import { USER_ROLES } from "../../shared/constants/domain.js";
import { now_iso } from "../../shared/utils/time_utils.js";
import { email_field, id_param, parse_input, password_field, phone_field, text_field } from "../../shared/utils/validation.js";

const params_schema = z.object({ id: id_param });
const list_schema = z.object({
  role: z.enum(USER_ROLES).optional(),
  q: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});
const create_schema = z.object({
  first_name: text_field("First name", 1, 60),
  last_name: text_field("Last name", 1, 60),
  email: email_field,
  phone: phone_field,
  role: z.enum(USER_ROLES, { error: "Pick a role." }),
  password: password_field,
});
const update_schema = z.object({
  first_name: text_field("First name", 1, 60).optional(),
  last_name: text_field("Last name", 1, 60).optional(),
  phone: phone_field.optional(),
  role: z.enum(USER_ROLES, { error: "Pick a role." }).optional(),
  active: z.boolean().optional(),
  password: password_field.optional(),
});

const user_columns = "id, first_name, last_name, email, phone, role, active, created_at";

export async function users_routes(app: FastifyInstance): Promise<void> {
  app.get("/api/users", async (request) => {
    require_user(request, "admin");
    const filters = parse_input(list_schema, request.query);
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (filters.role) {
      where.push("role = ?");
      params.push(filters.role);
    }
    if (filters.q) {
      where.push("(first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)");
      const like = `%${filters.q}%`;
      params.push(like, like, like);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const total = (db.prepare(`SELECT COUNT(*) AS c FROM users ${clause}`).get(...params) as { c: number }).c;
    const users = db
      .prepare(`SELECT ${user_columns} FROM users ${clause} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...params, filters.limit, filters.offset);
    return { total, users };
  });

  app.get("/api/users/staff", async (request) => {
    require_user(request, "admin");
    return { users: db.prepare("SELECT id, first_name, last_name FROM users WHERE role = 'staff' AND active = 1 ORDER BY first_name").all() };
  });

  app.post("/api/users", async (request, reply) => {
    require_user(request, "admin");
    const input = parse_input(create_schema, request.body);
    if (db.prepare("SELECT id FROM users WHERE email = ?").get(input.email)) {
      throw invalid("Some fields need attention.", { email: "This email is already registered." });
    }
    const now = now_iso();
    const result = db
      .prepare(
        `INSERT INTO users (first_name, last_name, email, phone, password_hash, role, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .run(input.first_name, input.last_name, input.email, input.phone, hash_password(input.password), input.role, now, now);
    const id = Number(result.lastInsertRowid);
    if (input.role === "participant") {
      db.prepare("INSERT INTO participant_profiles (user_id, updated_at) VALUES (?, ?)").run(id, now);
    }
    reply.code(201);
    return { user: db.prepare(`SELECT ${user_columns} FROM users WHERE id = ?`).get(id) };
  });

  app.patch("/api/users/:id", async (request) => {
    const admin = require_user(request, "admin");
    const { id } = parse_input(params_schema, request.params);
    const input = parse_input(update_schema, request.body);
    const current = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as
      | { first_name: string; last_name: string; phone: string | null; role: string; active: number }
      | undefined;
    if (!current) throw not_found("User not found.");
    if (id === admin.id && ((input.role && input.role !== "admin") || input.active === false)) {
      throw conflict("You cannot remove your own admin access.");
    }
    const next_role = input.role ?? current.role;
    if (current.role === "staff" && next_role !== "staff") {
      db.prepare("UPDATE booths SET staff_user_id = NULL WHERE staff_user_id = ?").run(id);
    }
    if (input.active === false) db.prepare("UPDATE booths SET staff_user_id = NULL WHERE staff_user_id = ?").run(id);
    db.prepare("UPDATE users SET first_name = ?, last_name = ?, phone = ?, role = ?, active = ?, updated_at = ? WHERE id = ?").run(
      input.first_name ?? current.first_name,
      input.last_name ?? current.last_name,
      input.phone === undefined ? current.phone : input.phone,
      next_role,
      input.active === undefined ? current.active : input.active ? 1 : 0,
      now_iso(),
      id,
    );
    if (input.password) db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hash_password(input.password), id);
    if (input.password || input.active === false || input.role) destroy_user_sessions(id);
    return { user: db.prepare(`SELECT ${user_columns} FROM users WHERE id = ?`).get(id) };
  });
}
