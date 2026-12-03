import Link from "next/link";
import { Row } from "@/components/common/row";
import { useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { CheckboxField } from "@/components/common/checkbox_field";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { Modal } from "@/components/common/modal";
import { QueueSteps } from "@/components/feature/queue_steps";
import { StatusTag } from "@/components/common/status_tag";
import { use_toast } from "@/components/common/toast";
import { api_get, api_post } from "@/services/api_service";
import { error_message } from "@/shared/utils/form_utils";
import { format_clock, format_date, format_date_time, format_queue_number } from "@/shared/utils/formatters";
import { format_text } from "@/shared/utils/format_text";
import type { EventItem, Ticket } from "@/types/models";

const STEP_HELP: Record<string, string> = {
  issued: "Finish your registration to confirm this ticket.",
  registered: "You are registered. Join the event when it is running.",
  joined: "You have joined. Your number is queued after you finish.",
  finished: "You finished. The next free booth will call your number.",
  claimed: "Claimed. Nothing else to do.",
  expired: "This ticket expired and left the queue.",
  cancelled: "This ticket was cancelled.",
};

export function TicketCard({ ticket, on_changed, show_event_link = true }: { ticket: Ticket; on_changed: () => void; show_event_link?: boolean }) {
  const toast = use_toast();
  const [waiver_open, set_waiver_open] = useState(false);
  const [waiver, set_waiver] = useState<EventItem | null>(null);
  const [accepted, set_accepted] = useState(false);
  const [accept_error, set_accept_error] = useState("");
  const [cancel_open, set_cancel_open] = useState(false);
  const [busy, set_busy] = useState(false);

  async function start_registration() {
    set_busy(true);
    try {
      const result = await api_get<{ event: EventItem }>(`/events/${ticket.event_id}`);
      if (result.event.requires_waiver) {
        set_waiver(result.event);
        set_accepted(false);
        set_accept_error("");
        set_waiver_open(true);
      } else {
        await finish_registration(false);
      }
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  async function finish_registration(accept: boolean) {
    if (waiver_open && !accept) {
      set_accept_error("Accept the waiver to continue.");
      return;
    }
    set_busy(true);
    try {
      await api_post(`/tickets/${ticket.id}/complete_registration`, { accept_waiver: accept });
      set_waiver_open(false);
      toast("Registration finished.");
      on_changed();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  async function join() {
    set_busy(true);
    try {
      await api_post(`/tickets/${ticket.id}/check_in`);
      toast("You joined the event.");
      on_changed();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  async function cancel() {
    set_busy(true);
    try {
      await api_post(`/tickets/${ticket.id}/cancel`);
      set_cancel_open(false);
      toast("Ticket cancelled.");
      on_changed();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  const queue = ticket.queue && (ticket.queue.status === "waiting" || ticket.queue.status === "serving") ? ticket.queue : null;
  const can_cancel = ["issued", "registered", "joined"].includes(ticket.status);

  return (
    <article className="ticket_card">
      <div className="card_row">
        <div className="slip_number">
          <span className="muted">{format_text(queue ? "Your Queue Number" : "Ticket Number")}</span>
          <span className="ticket_number">{queue ? format_queue_number(queue.queue_number) : ticket.number}</span>
          {queue ? <span className="muted">{ticket.number}</span> : null}
        </div>
        <StatusTag value={queue ? queue.status : ticket.status} />
      </div>
      <div className="page_head_text">
        <h2>{show_event_link ? <Link href={`/events/${ticket.event_id}`}>{format_text(ticket.event.title)}</Link> : format_text(ticket.event.title)}</h2>
        <p className="muted">{format_date(ticket.event.event_date)} at {ticket.event.venue}</p>
      </div>
      <QueueSteps ticket={ticket} />
      <Banner kind={ticket.status === "expired" || ticket.status === "cancelled" ? "warning" : "info"}>{STEP_HELP[ticket.status] ?? ""}</Banner>
      {queue ? (
        <div className="queue_panel" aria-live="polite">
          <div><span className="muted">{format_text(queue.status === "serving" ? "Go To" : "People Ahead")}</span><span className="queue_big">{queue.status === "serving" ? (queue.booth_name ?? `Booth ${queue.booth_number ?? ""}`) : queue.ahead}</span></div>
          <div><span className="muted">{format_text(queue.status === "serving" ? "Status" : "Estimated Wait")}</span><span className="queue_big">{queue.status === "serving" ? format_text("Your Turn") : `${queue.wait_minutes ?? 1} min`}</span></div>
          <div><span className="muted">{format_text("Claim Before")}</span><span className="queue_big">{format_clock(queue.expires_at)}</span></div>
        </div>
      ) : null}
      <p className="muted">{format_text("Issued")} {format_date_time(ticket.created_at)}</p>
      {ticket.status === "issued" || ticket.status === "registered" || can_cancel ? (
        <Row>
          {ticket.status === "issued" ? <Button variant="primary" loading={busy} onClick={() => void start_registration()}>Finish Registration</Button> : null}
          {ticket.status === "registered" ? <Button variant="primary" loading={busy} disabled={ticket.event.status !== "running"} onClick={() => void join()}>Join Event</Button> : null}
          {can_cancel ? <Button variant="danger" onClick={() => set_cancel_open(true)}>Cancel Ticket</Button> : null}
        </Row>
      ) : null}
      <Modal
        open={waiver_open}
        title="Accept Waiver"
        onClose={() => set_waiver_open(false)}
        footer={<><Button onClick={() => set_waiver_open(false)} grow>Cancel</Button><Button variant="primary" loading={busy} onClick={() => void finish_registration(accepted)} grow>Finish Registration</Button></>}
      >
        <p>{waiver?.waiver_text}</p>
        <CheckboxField label="I have read and accept this waiver." checked={accepted} onChange={set_accepted} error={accept_error} />
      </Modal>
      <ConfirmDialog open={cancel_open} title="Cancel Ticket" message="This ticket will leave the queue and cannot be restored." action_label="Cancel Ticket" danger loading={busy} onConfirm={() => void cancel()} onClose={() => set_cancel_open(false)} />
    </article>
  );
}
