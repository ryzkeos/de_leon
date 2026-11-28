export const USER_ROLES = ["admin", "staff", "participant"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const EVENT_STATUSES = ["draft", "open", "running", "finished", "closed", "cancelled"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const BOOTH_HOLDING_EVENT_STATUSES: EventStatus[] = ["draft", "open", "running", "finished"];

export const EVENT_TRANSITIONS: Record<EventStatus, EventStatus[]> = {
  draft: ["open", "cancelled"],
  open: ["draft", "running", "cancelled"],
  running: ["finished", "cancelled"],
  finished: ["closed", "cancelled"],
  closed: [],
  cancelled: [],
};

export const TICKET_STATUSES = ["issued", "registered", "joined", "finished", "claimed", "expired", "cancelled"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const ENTRY_STATUSES = ["waiting", "serving", "claimed", "expired", "skipped", "removed"] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];

export const BOOTH_STATUSES = ["open", "closed"] as const;
export type BoothStatus = (typeof BOOTH_STATUSES)[number];

export const SEX_VALUES = ["female", "male", "other", "undisclosed"] as const;
export const MAX_LOGIN_ATTEMPTS = 8;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const SWEEP_INTERVAL_MS = 30 * 1000;
export const SERVING_TIMEOUT_MINUTES = 15;
