import Link from "next/link";
import type { ReactNode } from "react";
import { IconButton } from "@/components/common/icon_button";
import { Logo } from "@/components/common/logo";
import { ProfileMenu } from "@/components/navigation/profile_menu";
import { RouteGuard } from "@/components/navigation/route_guard";
import { SectionNav, type NavItem } from "@/components/navigation/section_nav";
import { APP_NAME } from "@/config/app_config";
import { use_auth } from "@/state/auth_context";
import { use_theme } from "@/state/theme_context";
import type { UserRole } from "@/types/models";

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  participant: [
    { href: "/events", label: "Events", icon: "calendar" },
    { href: "/tickets", label: "My Queue", icon: "queue" },
  ],
  staff: [
    { href: "/station", label: "Queue Desk", icon: "queue" },
    { href: "/events", label: "Events", icon: "calendar" },
  ],
  admin: [
    { href: "/admin/events", label: "Events", icon: "calendar" },
    { href: "/station", label: "Queue Desk", icon: "queue" },
    { href: "/admin/users", label: "Users", icon: "users" },
  ],
};

export function AppLayout({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
  const { user } = use_auth();
  const { theme, toggle } = use_theme();
  const items = user ? NAV_BY_ROLE[user.role] : [];

  return (
    <RouteGuard roles={roles}>
      <a href="#main" className="skip_link">Skip to Content</a>
      <header className="app_header">
        <div className="app_header_inner">
          <Link href="/home" className="brand" aria-label={APP_NAME}><Logo size={34} /><span className="brand_name">{APP_NAME}</span></Link>
          <div className="header_tools">
            <Link href="/board" className="header_link" aria-label="Open Board" title="Open Board">Board</Link>
            <IconButton icon={theme === "dark" ? "sun" : "moon"} label={theme === "dark" ? "Use Light Theme" : "Use Dark Theme"} onClick={toggle} />
            <ProfileMenu />
          </div>
        </div>
        <div className="app_header_inner">
          <SectionNav items={items} label="Main" />
        </div>
      </header>
      <main id="main" className="page_frame">{children}</main>
    </RouteGuard>
  );
}
