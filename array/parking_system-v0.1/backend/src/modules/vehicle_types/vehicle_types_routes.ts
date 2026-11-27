import { Router } from "express";
import { z } from "zod";
import { query_all, query_one, run } from "../../infrastructure/database/database_connection";
import { not_found } from "../../core/errors/application_error";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";
import { client_ip, parse_id } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";

const money = (label: string) => z.number({ message: `Enter ${label}` }).int(`${label} Must Be A Whole Number`).min(0, `${label} Cannot Be Negative`);

const rate_fields = {
  name: z.string().trim().min(2, "Enter The Name").max(40),
  description: z.string().trim().max(160).optional().nullable().transform((v) => v || null),
  base_minutes: z.number({ message: "Enter Base Minutes" }).int().min(1, "Use At Least 1 Minute"),
  base_fee_cents: money("Base Fee"),
  extra_hour_fee_cents: money("Extra Hour Fee"),
  daily_max_cents: money("Daily Maximum"),
  grace_minutes: money("Grace Minutes"),
  lost_ticket_fee_cents: money("Lost Ticket Fee"),
  is_active: z.boolean().optional(),
};

const create_schema = z.object({ code: z.string().trim().toLowerCase().regex(/^[a-z_]{2,20}$/, "Use 2 To 20 Lowercase Letters"), ...rate_fields });
const update_schema = z.object(rate_fields).partial();

export const vehicle_types_router = Router();
vehicle_types_router.use(require_auth);

vehicle_types_router.get("/", (_req, res) => {
  res.json({ data: query_all("SELECT * FROM vehicle_types ORDER BY name") });
});

vehicle_types_router.post("/", require_role("admin", "manager"), (req, res) => {
  const b = create_schema.parse(req.body);
  const id = run(
    "INSERT INTO vehicle_types (code, name, description, base_minutes, base_fee_cents, extra_hour_fee_cents, daily_max_cents, grace_minutes, lost_ticket_fee_cents, is_active) VALUES (?,?,?,?,?,?,?,?,?,?)",
    b.code, b.name, b.description, b.base_minutes, b.base_fee_cents, b.extra_hour_fee_cents, b.daily_max_cents, b.grace_minutes, b.lost_ticket_fee_cents, b.is_active === false ? 0 : 1,
  ).id;
  write_audit(req.user!.id, "vehicle_type_created", "vehicle_type", id, { code: b.code }, client_ip(req));
  res.status(201).json({ data: query_one("SELECT * FROM vehicle_types WHERE id = ?", id) });
});

vehicle_types_router.patch("/:id", require_role("admin", "manager"), (req, res) => {
  const id = parse_id(req.params.id);
  if (!query_one("SELECT id FROM vehicle_types WHERE id = ?", id)) throw not_found("Vehicle Type");
  const body = update_schema.parse(req.body);
  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined) continue;
    sets.push(`${key} = ?`);
    values.push(typeof value === "boolean" ? (value ? 1 : 0) : (value as string | number | null));
  }
  if (sets.length) run(`UPDATE vehicle_types SET ${sets.join(", ")} WHERE id = ?`, ...values, id);
  write_audit(req.user!.id, "vehicle_type_updated", "vehicle_type", id, body, client_ip(req));
  res.json({ data: query_one("SELECT * FROM vehicle_types WHERE id = ?", id) });
});
