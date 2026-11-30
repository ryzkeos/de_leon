import { useEffect, useState, type CSSProperties } from "react";
import { API_BASE } from "@/config/app_config";
import { initials } from "@/shared/utils/formatters";

interface AvatarProps {
  user: { id: number; first_name: string; last_name: string; avatar_version?: number };
  size?: string;
}

export function Avatar({ user, size = "2rem" }: AvatarProps) {
  const [failed, set_failed] = useState(false);

  useEffect(() => {
    set_failed(false);
  }, [user.id, user.avatar_version]);

  const show = (user.avatar_version ?? 0) > 0 && !failed;
  return (
    <span className="avatar" style={{ "--avatar_size": size } as CSSProperties} aria-hidden="true">
      {show ? <img src={`${API_BASE}/users/${user.id}/avatar?v=${user.avatar_version}`} alt="" onError={() => set_failed(true)} /> : initials(user.first_name, user.last_name)}
    </span>
  );
}
