import { Icon } from "@/components/common/icon";
import { format_text } from "@/shared/utils/format_text";
import type { Ticket } from "@/types/models";

const STEPS = ["Ticket", "Registered", "Joined", "Finished", "In Queue", "Claimed"];

export function step_index(ticket: Ticket): number {
  const in_queue = ticket.queue && ["waiting", "serving"].includes(ticket.queue.status);
  switch (ticket.status) {
    case "issued": return 0;
    case "registered": return 1;
    case "joined": return 2;
    case "finished": return in_queue ? 4 : 3;
    case "claimed": return 5;
    default: return -1;
  }
}

export function QueueSteps({ ticket }: { ticket: Ticket }) {
  const current = step_index(ticket);
  if (current < 0) return null;
  return (
    <ol className="queue_steps" aria-label="Progress">
      {STEPS.map((step, index) => {
        const state = index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li key={step} className={`queue_step queue_step_${state}`} aria-current={state === "current" ? "step" : undefined}>
            <span className="queue_step_dot">{state === "done" ? <Icon name="check" size={12} /> : index + 1}</span>
            <span className="queue_step_label">{format_text(step)}</span>
          </li>
        );
      })}
    </ol>
  );
}
