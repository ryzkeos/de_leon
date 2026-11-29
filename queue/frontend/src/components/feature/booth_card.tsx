import { Button } from "@/components/common/button";
import { Row } from "@/components/common/row";
import { StatusTag } from "@/components/common/status_tag";
import { format_text } from "@/shared/utils/format_text";
import { format_queue_number, full_name } from "@/shared/utils/formatters";
import type { Booth, QueueRow } from "@/types/models";

interface BoothCardProps {
  booth: Booth;
  serving: QueueRow | undefined;
  next_up: QueueRow[];
  waiting_count: number;
  allowed: boolean;
  busy: boolean;
  on_call: () => void;
  on_claim: (entry_id: number) => void;
  on_skip: (entry_id: number) => void;
  on_toggle: () => void;
}

export function BoothCard({ booth, serving, next_up, waiting_count, allowed, busy, on_call, on_claim, on_skip, on_toggle }: BoothCardProps) {
  const staff = booth.staff_user_id ? full_name(booth.staff_first_name, booth.staff_last_name) : "No Staff Assigned";
  const reason = allowed ? undefined : "This booth is not assigned to you.";
  return (
    <div className="booth_card">
      <div className="card_row">
        <h3>{format_text(booth.name)}</h3>
        <StatusTag value={booth.status} />
      </div>
      <p className="muted">{format_text(staff)} · {booth.served_count} {format_text("Served")}</p>
      <span className="muted">{format_text("Now Serving")}</span>
      <div className={["booth_serving", serving ? "" : "booth_serving_empty"].join(" ")} aria-live="polite">{serving ? format_queue_number(serving.queue_number) : format_text("No Number Called")}</div>
      <p className="muted booth_person">{serving ? `${full_name(serving.first_name, serving.last_name)} · ${serving.ticket_number}` : "\u00a0"}</p>
      <div className="board_next" aria-label="Next In Line">{next_up.length === 0 ? <span className="muted">{format_text("Nobody In Line")}</span> : next_up.map((row) => <span key={row.id}>{format_queue_number(row.queue_number)}</span>)}</div>
      <Row>
        {serving ? (
          <>
            <Button variant="primary" icon="check" disabled={!allowed || busy} title={reason} onClick={() => on_claim(serving.id)}>Claimed</Button>
            <Button icon="skip" disabled={!allowed || busy} title={reason} onClick={() => on_skip(serving.id)}>Skip</Button>
          </>
        ) : (
          <Button variant="primary" icon="megaphone" disabled={!allowed || busy || booth.status !== "open" || waiting_count === 0} title={reason ?? (booth.status !== "open" ? "Open the booth first." : waiting_count === 0 ? "No tickets are waiting." : undefined)} onClick={on_call}>Call Next</Button>
        )}
        <Button disabled={!allowed || busy || Boolean(serving)} title={reason ?? (serving ? "Finish the current ticket first." : undefined)} onClick={on_toggle}>{booth.status === "open" ? "Close Booth" : "Open Booth"}</Button>
      </Row>
    </div>
  );
}
