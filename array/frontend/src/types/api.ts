export type UserRole = "admin" | "manager" | "attendant";
export type SlotStatus = "available" | "occupied" | "inaccessible";
export type PaymentMethod = "cash" | "card" | "ewallet";

export interface Profile {
  id: number; employee_no: string; full_name: string; username: string; email: string | null;
  phone: string | null; role: UserRole; last_login_at: string | null; created_at: string; avatar_version: string | null;
}
export interface UserRecord extends Profile { is_active: number }
export interface VehicleType {
  id: number; code: string; name: string; description: string | null; base_minutes: number; base_fee_cents: number;
  extra_hour_fee_cents: number; daily_max_cents: number; grace_minutes: number; lost_ticket_fee_cents: number; is_active: number;
}
export interface Counts { total: number; available: number; occupied: number; inaccessible: number }
export interface AreaSummary extends Counts { id: number; name: string; vehicle_type_id: number; vehicle_type_name: string }
export interface LevelSummary extends Counts { id: number; name: string; level_number: number; is_active: boolean; areas: AreaSummary[] }
export interface Overview { totals: Counts; levels: LevelSummary[] }
export interface SlotRecord {
  id: number; code: string; status: SlotStatus; inaccessible_reason: string | null;
  ticket_no: string | null; plate_number: string | null; entry_at: string | null;
}
export interface Ticket {
  id: number; ticket_no: string; plate_number: string; driver_name: string | null; contact_number: string | null;
  notes: string | null; entry_at: string; exit_at: string | null; status: "active" | "paid"; is_lost: number;
  vehicle_type_id: number; vehicle_type_name: string; slot_id: number; slot_code: string; area_name: string;
  level_id: number; level_name: string; issued_by_name: string;
}
export interface Quote {
  ticket_id: number; entry_at: string; exit_at: string; duration_minutes: number;
  parking_fee_cents: number; lost_ticket_fee_cents: number; amount_cents: number;
}
export interface Receipt {
  id: number; receipt_no: string; duration_minutes: number; parking_fee_cents: number; lost_ticket_fee_cents: number;
  amount_cents: number; method: PaymentMethod; amount_tendered_cents: number; change_cents: number; paid_at: string;
  ticket_no: string; plate_number: string; entry_at: string; exit_at: string; is_lost: number; vehicle_type_name: string;
  level_name: string; area_name: string; slot_code: string; received_by_name: string;
}
export interface IncomeRow { total_cents: number; payments: number }
export interface IncomeReport extends IncomeRow {
  lost_fees_cents: number;
  by_level: (IncomeRow & { level_id: number; level_name: string; level_number: number })[];
  by_vehicle_type: (IncomeRow & { vehicle_type_id: number; vehicle_type_name: string })[];
  by_method: (IncomeRow & { method: PaymentMethod })[];
  by_attendant: (IncomeRow & { user_id: number; full_name: string })[];
}
export interface AuditEntry {
  id: number; action: string; entity: string; entity_id: number | null; details: string | null;
  ip_address: string | null; created_at: string; user_name: string | null; user_role: UserRole | null;
}
export interface Paged<T> { data: T[]; meta: { page: number; page_size: number; total: number } }

export interface BoardSlot {
  id: number; code: string; status: SlotStatus; inaccessible_reason: string | null;
  ticket_id: number | null; ticket_no: string | null; plate_number: string | null; entry_at: string | null;
}
export interface BoardArea { id: number; name: string; vehicle_type_id: number; vehicle_type_name: string; slots: BoardSlot[] }
export interface BoardLevel { id: number; name: string; level_number: number; is_active: boolean; areas: BoardArea[] }
export interface Board { levels: BoardLevel[] }
