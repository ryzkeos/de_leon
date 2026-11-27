import type { UserRole } from "@/types/api";

export const APP_NAME = "De Leon Parking";

export interface NavItem { href: string; label: string; icon: string; roles: UserRole[] }

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: "grid", roles: ["admin", "manager", "attendant"] },
  { href: "/entrance", label: "Entrance", icon: "log_in", roles: ["admin", "manager", "attendant"] },
  { href: "/exit", label: "Exit", icon: "log_out", roles: ["admin", "manager", "attendant"] },
  { href: "/tickets", label: "Tickets", icon: "ticket", roles: ["admin", "manager", "attendant"] },
  { href: "/parking", label: "Parking", icon: "layers", roles: ["admin", "manager"] },
  { href: "/rates", label: "Rates", icon: "tag", roles: ["admin", "manager"] },
  { href: "/reports", label: "Reports", icon: "chart", roles: ["admin", "manager"] },
  { href: "/users", label: "Users", icon: "users", roles: ["admin"] },
  { href: "/audit_logs", label: "Activity", icon: "clock", roles: ["admin", "manager"] },
];
