import { Router } from "express";
import { z } from "zod";
import { query_all, query_one, run, with_transaction } from "../../infrastructure/database/database_connection";
import { bad_request, conflict, not_found } from "../../core/errors/application_error";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";
import { client_ip, parse_id } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";
import { parking_board, parking_overview } from "./parking_service";

const level_schema = z.object({
  level_number: z.number({ message: "Enter The Level Number" }).int().min(-5, "Use A Level Between -5 And 100").max(100, "Use A Level Between -5 And 100"),
  name: z.string().trim().min(2, "Enter The Level Name").max(40),
  is_active: z.boolean().optional(),
});
const area_schema = z.object({
  level_id: z.number({ message: "Choose A Level" }).int().positive("Choose A Level"),
  vehicle_type_id: z.number({ message: "Choose A Vehicle Type" }).int().positive("Choose A Vehicle Type"),
  name: z.string().trim().min(2, "Enter The Area Name").max(40),
});
const bulk_slots_schema = z.object({
  prefix: z.string().trim().min(1, "Enter A Prefix").max(8).regex(/^[A-Za-z0-9]+$/, "Use Letters And Numbers"),
  count: z.number({ message: "Enter How Many Slots" }).int().min(1, "Add At Least 1 Slot").max(200, "Add At Most 200 Slots"),
});
const status_schema = z.object({
  status: z.enum(["available", "inaccessible"], { message: "Choose A Status" }),
  reason: z.string().trim().max(160).optional().nullable().transform((v) => v || null),
});

export const parking_router = Router();
parking_router.use(require_auth);
const manage = require_role("admin", "manager");

parking_router.get("/overview", (_req, res) => {
  res.json({ data: parking_overview() });
});

parking_router.get("/board", (_req, res) => {
  res.json({ data: parking_board() });
});

parking_router.get("/levels", (_req, res) => {
  res.json({ data: query_all("SELECT id, level_number, name, is_active FROM levels ORDER BY level_number") });
});

parking_router.post("/levels", manage, (req, res) => {
  const body = level_schema.parse(req.body);
  const id = run("INSERT INTO levels (level_number, name, is_active) VALUES (?,?,?)", body.level_number, body.name, body.is_active === false ? 0 : 1).id;
  write_audit(req.user!.id, "level_created", "level", id, body, client_ip(req));
  res.status(201).json({ data: query_one("SELECT id, level_number, name, is_active FROM levels WHERE id = ?", id) });
});

parking_router.patch("/levels/:id", manage, (req, res) => {
  const id = parse_id(req.params.id);
  const body = level_schema.partial().parse(req.body);
  if (!query_one("SELECT id FROM levels WHERE id = ?", id)) throw not_found("Level");
  if (body.is_active === false) {
    const busy = query_one("SELECT s.id FROM slots s JOIN areas a ON a.id = s.area_id WHERE a.level_id = ? AND s.status = 'occupied' LIMIT 1", id);
    if (busy) throw conflict("Level Has Parked Vehicles. Close It After They Exit");
  }
  const current = query_one<{ level_number: number; name: string; is_active: number }>("SELECT level_number, name, is_active FROM levels WHERE id = ?", id)!;
  run(
    "UPDATE levels SET level_number = ?, name = ?, is_active = ? WHERE id = ?",
    body.level_number ?? current.level_number,
    body.name ?? current.name,
    body.is_active === undefined ? current.is_active : body.is_active ? 1 : 0,
    id,
  );
  write_audit(req.user!.id, "level_updated", "level", id, body, client_ip(req));
  res.json({ data: query_one("SELECT id, level_number, name, is_active FROM levels WHERE id = ?", id) });
});

parking_router.post("/areas", manage, (req, res) => {
  const body = area_schema.parse(req.body);
  if (!query_one("SELECT id FROM levels WHERE id = ?", body.level_id)) throw bad_request("Level Not Found", { level_id: "Choose A Valid Level" });
  if (!query_one("SELECT id FROM vehicle_types WHERE id = ?", body.vehicle_type_id)) throw bad_request("Vehicle Type Not Found", { vehicle_type_id: "Choose A Valid Vehicle Type" });
  const id = run("INSERT INTO areas (level_id, vehicle_type_id, name) VALUES (?,?,?)", body.level_id, body.vehicle_type_id, body.name).id;
  write_audit(req.user!.id, "area_created", "area", id, body, client_ip(req));
  res.status(201).json({ data: query_one("SELECT * FROM areas WHERE id = ?", id) });
});

parking_router.post("/areas/:id/slots", manage, (req, res) => {
  const area_id = parse_id(req.params.id);
  const body = bulk_slots_schema.parse(req.body);
  if (!query_one("SELECT id FROM areas WHERE id = ?", area_id)) throw not_found("Area");
  const created = with_transaction(() => {
    const start = (query_one<{ n: number }>("SELECT COUNT(*) n FROM slots WHERE area_id = ?", area_id)?.n ?? 0) + 1;
    for (let i = 0; i < body.count; i++) {
      run("INSERT INTO slots (area_id, code) VALUES (?,?)", area_id, `${body.prefix.toUpperCase()}-${String(start + i).padStart(2, "0")}`);
    }
    return body.count;
  });
  write_audit(req.user!.id, "slots_created", "area", area_id, { count: created, prefix: body.prefix }, client_ip(req));
  res.status(201).json({ data: { created } });
});

parking_router.get("/areas/:id/slots", (req, res) => {
  const area_id = parse_id(req.params.id);
  res.json({
    data: query_all(
      `SELECT s.id, s.code, s.status, s.inaccessible_reason, t.ticket_no, t.plate_number, t.entry_at
       FROM slots s LEFT JOIN tickets t ON t.slot_id = s.id AND t.status = 'active'
       WHERE s.area_id = ? ORDER BY s.code`,
      area_id,
    ),
  });
});

parking_router.patch("/slots/:id/status", manage, (req, res) => {
  const id = parse_id(req.params.id);
  const body = status_schema.parse(req.body);
  const slot = query_one<{ status: string }>("SELECT status FROM slots WHERE id = ?", id);
  if (!slot) throw not_found("Slot");
  if (slot.status === "occupied") throw conflict("Slot Is Occupied. Wait For The Vehicle To Exit");
  if (body.status === "inaccessible" && !body.reason) throw bad_request("Enter A Reason", { reason: "Enter A Reason" });
  run("UPDATE slots SET status = ?, inaccessible_reason = ? WHERE id = ?", body.status, body.status === "inaccessible" ? body.reason : null, id);
  write_audit(req.user!.id, "slot_status_changed", "slot", id, { from: slot.status, to: body.status, reason: body.reason }, client_ip(req));
  res.json({ data: query_one("SELECT id, code, status, inaccessible_reason FROM slots WHERE id = ?", id) });
});
