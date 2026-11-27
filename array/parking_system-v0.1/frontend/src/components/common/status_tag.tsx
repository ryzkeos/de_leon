import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

const TONES: Record<string, { tone: string; icon: string }> = {
  available: { tone: "success", icon: "check" },
  occupied: { tone: "info", icon: "car" },
  inaccessible: { tone: "warning", icon: "alert" },
  active: { tone: "info", icon: "clock" },
  paid: { tone: "success", icon: "check" },
  inactive: { tone: "error", icon: "close" },
};

export function StatusTag({ status }: { status: string }) {
  const meta = TONES[status] ?? { tone: "info", icon: "help" };
  return (
    <span className={`status_tag status_tag_${meta.tone}`}>
      <Icon name={meta.icon} size={14} />
      {format_text(status)}
    </span>
  );
}
