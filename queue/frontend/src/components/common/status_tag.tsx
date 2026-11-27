import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";

type Tone = "success" | "warning" | "error" | "info" | "neutral";

const TONES: Record<string, { tone: Tone; icon: IconName }> = {
  draft: { tone: "neutral", icon: "edit" },
  open: { tone: "success", icon: "check" },
  running: { tone: "info", icon: "play" },
  finished: { tone: "info", icon: "flag" },
  closed: { tone: "neutral", icon: "x" },
  cancelled: { tone: "error", icon: "x" },
  issued: { tone: "warning", icon: "ticket" },
  registered: { tone: "info", icon: "check" },
  joined: { tone: "info", icon: "users" },
  claimed: { tone: "success", icon: "check" },
  expired: { tone: "error", icon: "clock" },
  waiting: { tone: "warning", icon: "clock" },
  serving: { tone: "success", icon: "megaphone" },
  skipped: { tone: "neutral", icon: "skip" },
  removed: { tone: "neutral", icon: "x" },
  active: { tone: "success", icon: "check" },
  inactive: { tone: "neutral", icon: "x" },
  admin: { tone: "info", icon: "settings" },
  staff: { tone: "info", icon: "booth" },
  participant: { tone: "neutral", icon: "user" },
  not_open_yet: { tone: "warning", icon: "clock" },
  full: { tone: "error", icon: "alert" },
  unavailable: { tone: "neutral", icon: "x" },
};

export function StatusTag({ value, label }: { value: string; label?: string }) {
  const style = TONES[value] ?? { tone: "neutral" as Tone, icon: "info" as IconName };
  const text = format_text(label ?? value.replace(/_/g, " "));
  return (
    <span className={`status_tag status_tag_${style.tone}`}>
      <Icon name={style.icon} size={14} />
      <span>{text}</span>
    </span>
  );
}
