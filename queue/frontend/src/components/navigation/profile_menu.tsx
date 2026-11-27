import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/common/icon";
import { use_auth } from "@/state/auth_context";
import { full_name, initials } from "@/shared/utils/formatters";
import { format_text } from "@/shared/utils/format_text";

export function ProfileMenu() {
  const { user, logout } = use_auth();
  const router = useRouter();
  const [open, set_open] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    function on_pointer(event: MouseEvent) {
      if (root.current && !root.current.contains(event.target as Node)) set_open(false);
    }
    document.addEventListener("mousedown", on_pointer);
    return () => document.removeEventListener("mousedown", on_pointer);
  }, [open]);

  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [open]);

  if (!user) return null;
  const name = full_name(user.first_name, user.last_name);

  function on_menu_key(event: React.KeyboardEvent) {
    const items = Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      set_open(false);
      trigger.current?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  async function sign_out() {
    set_open(false);
    await logout();
    await router.push("/");
  }

  return (
    <div className="profile_menu" ref={root} onKeyDown={on_menu_key}>
      <button
        ref={trigger}
        type="button"
        className="profile_trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={name}
        onClick={() => set_open((current) => !current)}
      >
        <span className="avatar" aria-hidden="true">{initials(user.first_name, user.last_name)}</span>
        <span className="profile_name">{name}</span>
        <Icon name="chevron_down" size={16} />
      </button>
      {open ? (
        <div className="menu_panel" role="menu">
          <Link href="/home" role="menuitem" className="menu_item" onClick={() => set_open(false)}>
            <Icon name="home" size={18} />{format_text("Home")}
          </Link>
          <Link href="/profile" role="menuitem" className="menu_item" onClick={() => set_open(false)}>
            <Icon name="user" size={18} />{format_text("Profile")}
          </Link>
          {user.role === "admin" ? (
            <Link href="/admin/events" role="menuitem" className="menu_item" onClick={() => set_open(false)}>
              <Icon name="settings" size={18} />{format_text("Admin")}
            </Link>
          ) : null}
          <button type="button" role="menuitem" className="menu_item" onClick={() => void sign_out()}>
            <Icon name="log_out" size={18} />{format_text("Log Out")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
