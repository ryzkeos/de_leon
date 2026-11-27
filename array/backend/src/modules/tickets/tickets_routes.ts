import { Router } from "express";
import { z } from "zod";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { client_ip, parse_id, parse_page } from "../../shared/utils/route_utils";
import { get_ticket, issue_ticket, list_tickets, lookup_active_ticket, quote_ticket } from "./tickets_service";

const text = z.string().trim().max(120).optional().nullable().transform((v) => v || null);

const issue_schema = z.object({
  plate_number: z.string().trim().min(2, "Enter The Plate Number").max(12, "Use At Most 12 Characters").regex(/^[A-Za-z0-9 -]+$/, "Use Letters, Numbers And Dashes"),
  vehicle_type_id: z.number({ message: "Choose A Vehicle Type" }).int().positive("Choose A Vehicle Type"),
  level_id: z.number().int().positive().optional().nullable(),
  slot_id: z.number().int().positive().optional().nullable(),
  driver_name: text,
  contact_number: z.string().trim().max(20).regex(/^[0-9+\- ]*$/, "Use Digits Only").optional().nullable().transform((v) => v || null),
  notes: text,
});

export const tickets_router = Router();
tickets_router.use(require_auth);

tickets_router.get("/", (req, res) => {
  const { page, page_size, offset } = parse_page(req);
  const status = typeof req.query.status === "string" ? req.query.status : null;
  const q = typeof req.query.q === "string" && req.query.q.trim() ? req.query.q.trim() : null;
  const { items, total } = list_tickets(status, q, page_size, offset);
  res.json({ data: items, meta: { page, page_size, total } });
});

tickets_router.post("/", (req, res) => {
  const body = issue_schema.parse(req.body);
  res.status(201).json({ data: issue_ticket(body, req.user!.id, client_ip(req)) });
});

tickets_router.get("/lookup", (req, res) => {
  const q = z.string().trim().min(2, "Enter A Ticket Number Or Plate").parse(req.query.q);
  res.json({ data: lookup_active_ticket(q) });
});

tickets_router.get("/:id", (req, res) => {
  res.json({ data: get_ticket(parse_id(req.params.id)) });
});

tickets_router.get("/:id/quote", (req, res) => {
  res.json({ data: quote_ticket(parse_id(req.params.id), req.query.lost === "true") });
});
