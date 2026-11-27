export type UserRole = "admin" | "staff" | "participant";
export type EventStatus = "draft" | "open" | "running" | "finished" | "closed" | "cancelled";
export type TicketStatus = "issued" | "registered" | "joined" | "finished" | "claimed" | "expired" | "cancelled";
export type EntryStatus = "waiting" | "serving" | "claimed" | "expired" | "skipped" | "removed";

export interface SessionUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
}

export interface Profile {
  id: number;
  email: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  phone: string | null;
  birth_date: string | null;
  sex: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  profile_complete: boolean;
}

export interface EventItem {
  id: number;
  code: string;
  title: string;
  category: string;
  description: string | null;
  venue: string;
  event_date: string;
  start_time: string;
  end_time: string;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  max_tickets: number;
  booth_count: number;
  claim_window_minutes: number;
  requires_waiver: boolean;
  waiver_text: string | null;
  status: EventStatus;
  tickets_taken: number;
  tickets_left: number;
  registration_state: "open" | "not_open_yet" | "closed" | "full" | "unavailable";
}

export interface QueueInfo {
  entry_id: number;
  status: EntryStatus;
  queue_number: number;
  booth_id: number | null;
  booth_number: number | null;
  booth_name: string | null;
  queued_at: string;
  called_at: string | null;
  expires_at: string;
  ahead: number;
}

export interface Ticket {
  id: number;
  event_id: number;
  user_id: number;
  number: string;
  status: TicketStatus;
  waiver_accepted_at: string | null;
  registered_at: string | null;
  joined_at: string | null;
  finished_at: string | null;
  claimed_at: string | null;
  expired_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  event: { title: string; code: string; venue: string; event_date: string; start_time: string; status: EventStatus };
  owner: { first_name: string; last_name: string; email: string; phone: string | null };
  queue: QueueInfo | null;
}

export interface Booth {
  id: number;
  event_id: number;
  number: number;
  name: string;
  status: "open" | "closed";
  staff_user_id: number | null;
  staff_first_name: string | null;
  staff_last_name: string | null;
  waiting_count: number;
  serving_ticket_number: string | null;
}

export interface QueueRow {
  id: number;
  ticket_id: number;
  booth_id: number | null;
  queue_number: number;
  status: EntryStatus;
  queued_at: string;
  called_at: string | null;
  expires_at: string;
  ticket_number: string;
  booth_number: number | null;
  booth_name: string | null;
  first_name: string;
  last_name: string;
}

export interface ManagedUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  active: number;
  created_at: string;
}

export interface ActivityRow {
  id: number;
  action: string;
  detail: string | null;
  created_at: string;
  ticket_number: string | null;
  actor_first_name: string | null;
  actor_last_name: string | null;
}

export interface SettingsInfo {
  total_booths: number;
  allocated_booths: number;
  free_booths: number;
}

export interface BoardBooth {
  id: number;
  number: number;
  name: string;
  status: "open" | "closed";
  now_serving: string | null;
  waiting_count: number;
  next_up: string[];
}

export interface CountRow {
  status: string;
  count: number;
}
