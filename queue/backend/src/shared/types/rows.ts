import type { BoothStatus, EntryStatus, EventStatus, TicketStatus, UserRole } from "../constants/domain.js";

export interface UserRow {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  password_hash: string;
  avatar_version: number;
  role: UserRole;
  active: number;
  created_at: string;
  updated_at: string;
}

export interface SessionUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
  avatar_version: number;
}

export interface EventRow {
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
  requires_waiver: number;
  waiver_text: string | null;
  status: EventStatus;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface BoothRow {
  id: number;
  event_id: number;
  number: number;
  name: string;
  status: BoothStatus;
  staff_user_id: number | null;
}

export interface TicketRow {
  id: number;
  event_id: number;
  user_id: number;
  number: string;
  seq: number;
  status: TicketStatus;
  waiver_accepted_at: string | null;
  registered_at: string | null;
  joined_at: string | null;
  finished_at: string | null;
  claimed_at: string | null;
  expired_at: string | null;
  cancelled_at: string | null;
  created_at: string;
}

export interface EntryRow {
  id: number;
  event_id: number;
  ticket_id: number;
  booth_id: number | null;
  queue_number: number;
  status: EntryStatus;
  queued_at: string;
  called_at: string | null;
  completed_at: string | null;
  expires_at: string;
}
