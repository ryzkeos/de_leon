import { Router } from "express";
import { z } from "zod";
import { query_one, query_all, run, with_transaction } from "../../infrastructure/database/database_connection";
import { bad_request, not_found } from "../../core/errors/application_error";
import { require_auth } from "../../core/middleware/authentication_middleware";
import { PAYMENT_METHODS } from "../../shared/constants/user_roles";
import { client_ip, parse_id, parse_page } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";
import { quote_ticket } from "../tickets/tickets_service";

const pay_schema = z.object({
  ticket_id: z.number({ message: "Choose A Ticket" }).int().positive("Choose A Ticket"),
  method: z.enum(PAYMENT_METHODS, { message: "Choose A Payment Method" }),
  is_lost: z.boolean().optional(),
  amount_tendered_cents: z.number().int().min(0).optional(),
});

const RECEIPT_SELECT = `
  SELECT p.id, p.receipt_no, p.duration_minutes, p.parking_fee_cents, p.lost_ticket_fee_cents, p.amount_cents, p.method,
         p.amount_tendered_cents, p.change_cents, p.paid_at, t.ticket_no, t.plate_number, t.entry_at, t.exit_at, t.is_lost,
         vt.name vehicle_type_name, l.name level_name, a.name area_name, s.code slot_code, u.full_name received_by_name
  FROM payments p
  JOIN tickets t ON t.id = p.ticket_id
  JOIN vehicle_types vt ON vt.id = p.vehicle_type_id
  JOIN levels l ON l.id = p.level_id
  JOIN slots s ON s.id = t.slot_id
  JOIN areas a ON a.id = s.area_id
  JOIN users u ON u.id = p.received_by`;

export const payments_router = Router();
payments_router.use(require_auth);

payments_router.post("/", (req, res) => {
  const body = pay_schema.parse(req.body);
  const user = req.user!;
  const id = with_transaction(() => {
    const ticket = query_one<{ slot_id: number; vehicle_type_id: number; level_id: number }>(
      "SELECT t.slot_id, t.vehicle_type_id, a.level_id FROM tickets t JOIN slots s ON s.id = t.slot_id JOIN areas a ON a.id = s.area_id WHERE t.id = ?",
      body.ticket_id,
    );
    if (!ticket) throw not_found("Ticket");
    const quote = quote_ticket(body.ticket_id, body.is_lost === true);
    const tendered = body.method === "cash" ? (body.amount_tendered_cents ?? 0) : quote.amount_cents;
    if (tendered < quote.amount_cents) {
      throw bad_request("Cash Received Is Less Than The Amount Due", { amount_tendered_cents: "Enter An Amount Equal Or Higher Than The Total" });
    }
    const payment_id = run(
      `INSERT INTO payments (ticket_id, level_id, vehicle_type_id, duration_minutes, parking_fee_cents, lost_ticket_fee_cents, amount_cents, method, amount_tendered_cents, change_cents, received_by, paid_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      body.ticket_id, ticket.level_id, ticket.vehicle_type_id, quote.duration_minutes, quote.parking_fee_cents, quote.lost_ticket_fee_cents,
      quote.amount_cents, body.method, tendered, tendered - quote.amount_cents, user.id, quote.exit_at,
    ).id;
    const day = quote.exit_at.slice(0, 10).replaceAll("-", "");
    run("UPDATE payments SET receipt_no = ? WHERE id = ?", `RCP-${day}-${String(payment_id).padStart(6, "0")}`, payment_id);
    run("UPDATE tickets SET status = 'paid', exit_at = ?, is_lost = ? WHERE id = ?", quote.exit_at, body.is_lost ? 1 : 0, body.ticket_id);
    run("UPDATE slots SET status = 'available' WHERE id = ?", ticket.slot_id);
    write_audit(user.id, "payment_received", "payment", payment_id, { ticket_id: body.ticket_id, amount_cents: quote.amount_cents, method: body.method, lost: body.is_lost === true }, client_ip(req));
    return payment_id;
  });
  res.status(201).json({ data: query_one(`${RECEIPT_SELECT} WHERE p.id = ?`, id) });
});

payments_router.get("/", (req, res) => {
  const { page, page_size, offset } = parse_page(req);
  const own_only = req.user!.role === "attendant";
  const clause = own_only ? "WHERE p.received_by = ?" : "";
  const params = own_only ? [req.user!.id] : [];
  const total = query_one<{ n: number }>(`SELECT COUNT(*) n FROM payments p ${clause}`, ...params)?.n ?? 0;
  const items = query_all(`${RECEIPT_SELECT} ${clause} ORDER BY p.id DESC LIMIT ? OFFSET ?`, ...params, page_size, offset);
  res.json({ data: items, meta: { page, page_size, total } });
});

payments_router.get("/:id", (req, res) => {
  const receipt = query_one<{ received_by_name: string }>(`${RECEIPT_SELECT} WHERE p.id = ?`, parse_id(req.params.id));
  if (!receipt) throw not_found("Receipt");
  res.json({ data: receipt });
});
