import { Router } from "express";
import { z } from "zod";
import { query_all, query_one } from "../../infrastructure/database/database_connection";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";

const range_schema = z.object({
  from: z.string().datetime({ message: "Use A Valid Start Date" }).optional(),
  to: z.string().datetime({ message: "Use A Valid End Date" }).optional(),
});

export const reports_router = Router();
reports_router.use(require_auth, require_role("admin", "manager"));

reports_router.get("/income", (req, res) => {
  const range = range_schema.parse(req.query);
  const where: string[] = [];
  const params: string[] = [];
  if (range.from) { where.push("p.paid_at >= ?"); params.push(range.from); }
  if (range.to) { where.push("p.paid_at < ?"); params.push(range.to); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = query_one<{ total_cents: number; payments: number; lost_fees_cents: number }>(
    `SELECT COALESCE(SUM(p.amount_cents),0) total_cents, COUNT(*) payments, COALESCE(SUM(p.lost_ticket_fee_cents),0) lost_fees_cents FROM payments p ${clause}`,
    ...params,
  );
  const by_level = query_all(
    `SELECT l.id level_id, l.name level_name, l.level_number, COALESCE(SUM(p.amount_cents),0) total_cents, COUNT(p.id) payments
     FROM levels l LEFT JOIN payments p ON p.level_id = l.id ${range_join(where)}
     GROUP BY l.id ORDER BY l.level_number`,
    ...params,
  );
  const by_vehicle_type = query_all(
    `SELECT vt.id vehicle_type_id, vt.name vehicle_type_name, COALESCE(SUM(p.amount_cents),0) total_cents, COUNT(p.id) payments
     FROM vehicle_types vt LEFT JOIN payments p ON p.vehicle_type_id = vt.id ${range_join(where)}
     GROUP BY vt.id ORDER BY vt.name`,
    ...params,
  );
  const by_method = query_all(
    `SELECT p.method, SUM(p.amount_cents) total_cents, COUNT(*) payments FROM payments p ${clause} GROUP BY p.method ORDER BY p.method`,
    ...params,
  );
  const by_attendant = query_all(
    `SELECT u.id user_id, u.full_name, SUM(p.amount_cents) total_cents, COUNT(*) payments
     FROM payments p JOIN users u ON u.id = p.received_by ${clause} GROUP BY u.id ORDER BY total_cents DESC`,
    ...params,
  );
  res.json({ data: { ...total, by_level, by_vehicle_type, by_method, by_attendant } });
});

function range_join(where: string[]): string {
  return where.length ? `AND ${where.join(" AND ")}` : "";
}
