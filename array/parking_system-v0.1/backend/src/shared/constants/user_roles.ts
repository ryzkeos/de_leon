export const USER_ROLES = ["admin", "manager", "attendant"] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const SLOT_STATUSES = ["available", "occupied", "inaccessible"] as const;
export type SlotStatus = (typeof SLOT_STATUSES)[number];
export const PAYMENT_METHODS = ["cash", "card", "ewallet"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
