import Link from "next/link";
import { Row } from "@/components/common/row";
import { useRouter } from "next/router";
import { useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { IconButton } from "@/components/common/icon_button";
import { Modal } from "@/components/common/modal";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { EventForm } from "@/components/feature/event_form";
import { QueueTable } from "@/components/feature/queue_table";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, api_patch, api_post } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error, error_message, STATUS_LABELS } from "@/shared/utils/form_utils";
import { format_date, format_date_time, format_number, format_queue_number, format_time_of_day, full_name } from "@/shared/utils/formatters";
import { format_text } from "@/shared/utils/format_text";
import type { ActivityRow, Booth, CountRow, EventItem, EventStatus, QueueRow } from "@/types/models";

const NEXT_STATUS: Record<EventStatus, { status: EventStatus; label: string; danger?: boolean }[]> = {
  draft: [{ status: "open", label: "Open Registration" }, { status: "cancelled", label: "Cancel Event", danger: true }],
  open: [{ status: "running", label: "Start Event" }, { status: "draft", label: "Back To Draft" }, { status: "cancelled", label: "Cancel Event", danger: true }],
  running: [{ status: "finished", label: "End Event" }, { status: "cancelled", label: "Cancel Event", danger: true }],
  finished: [{ status: "closed", label: "Close Event" }, { status: "cancelled", label: "Cancel Event", danger: true }],
  closed: [],
  cancelled: [],
};

const ACTION_LABELS: Record<string, string> = {
  event_created: "Event Created", event_updated: "Event Updated", event_status: "Status Changed", ticket_issued: "Ticket Issued",
  registration_finished: "Registration Finished", ticket_joined: "Ticket Joined", ticket_finished: "Ticket Finished", ticket_queued: "Ticket Queued",
  ticket_called: "Ticket Called", ticket_claimed: "Ticket Claimed", ticket_expired: "Ticket Expired", ticket_skipped: "Ticket Skipped",
  ticket_removed: "Ticket Removed", ticket_cancelled: "Ticket Cancelled", booth_opened: "Booth Opened", booth_closed: "Booth Closed",
};

function BoothEditor({ booth, staff, onClose, onSaved }: { booth: Booth; staff: { id: number; first_name: string; last_name: string }[]; onClose: () => void; onSaved: () => void }) {
  const toast = use_toast();
  const [name, set_name] = useState(booth.name);
  const [staff_id, set_staff_id] = useState(booth.staff_user_id ? String(booth.staff_user_id) : "");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    set_busy(true);
    set_errors({});
    try {
      await api_patch(`/booths/${booth.id}`, { name, staff_user_id: staff_id ? Number(staff_id) : null });
      toast("Booth saved.");
      onSaved();
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <Modal open title="Edit Booth" onClose={onClose} footer={<><Button onClick={onClose} disabled={busy} grow>Cancel</Button><Button variant="primary" type="submit" form="booth_form" loading={busy} grow>Save Changes</Button></>}>
      <form id="booth_form" onSubmit={(event) => void submit(event)} noValidate>
        <TextField label="Booth Name" value={name} onChange={set_name} error={errors.name} />
        <SelectField label="Staff" value={staff_id} onChange={set_staff_id} options={staff.map((item) => ({ value: String(item.id), label: full_name(item.first_name, item.last_name) }))} placeholder="No Staff" error={errors.staff_user_id} />
      </form>
    </Modal>
  );
}

export default function AdminEventPage() {
  const router = useRouter();
  const toast = use_toast();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const [edit_open, set_edit_open] = useState(false);
  const [booth_edit, set_booth_edit] = useState<Booth | null>(null);
  const [status_target, set_status_target] = useState<{ status: EventStatus; label: string; danger?: boolean } | null>(null);
  const [busy, set_busy] = useState(false);

  const wait = () => Promise.reject(new DOMException("wait", "AbortError"));
  const event = use_async_data((signal) => (id ? api_get<{ event: EventItem }>(`/events/${id}`, signal) : wait()), [id]);
  const summary = use_async_data((signal) => (id ? api_get<{ tickets: CountRow[]; queue: CountRow[] }>(`/events/${id}/summary`, signal) : wait()), [id], 10000);
  const booths = use_async_data((signal) => (id ? api_get<{ booths: Booth[] }>(`/events/${id}/booths`, signal) : wait()), [id], 10000);
  const queue = use_async_data((signal) => (id ? api_get<{ queue: QueueRow[] }>(`/events/${id}/queue`, signal) : wait()), [id], 10000);
  const activity = use_async_data((signal) => (id ? api_get<{ activity: ActivityRow[] }>(`/events/${id}/activity`, signal) : wait()), [id], 15000);
  const staff = use_async_data((signal) => api_get<{ users: { id: number; first_name: string; last_name: string }[] }>("/users/staff", signal), []);

  const item = event.data?.event ?? null;

  function refresh_all() {
    event.reload();
    summary.reload();
    booths.reload();
    queue.reload();
    activity.reload();
  }

  async function change_status(next: EventStatus) {
    set_busy(true);
    try {
      await api_post(`/events/${id}/status`, { status: next });
      toast("Status updated.");
      set_status_target(null);
      refresh_all();
    } catch (error) {
      set_status_target(null);
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  async function toggle_booth(booth: Booth) {
    set_busy(true);
    try {
      await api_post(`/booths/${booth.id}/status`, { status: booth.status === "open" ? "closed" : "open" });
      toast(booth.status === "open" ? "Booth closed." : "Booth opened.");
      refresh_all();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  async function remove_entry(row: QueueRow) {
    try {
      await api_post(`/queue/${row.id}/remove`);
      toast("Ticket removed.");
      refresh_all();
    } catch (error) {
      toast(error_message(error), "error");
    }
  }

  const count = (rows: CountRow[] | undefined, key: string) => rows?.find((row) => row.status === key)?.count ?? 0;
  const tickets_total = (summary.data?.tickets ?? []).reduce((sum, row) => sum + row.count, 0);

  return (
    <AppLayout roles={["admin"]}>
      {event.status === "loading" ? <Skeleton rows={5} /> : null}
      {event.status === "error" ? <ErrorState message={event.error?.message ?? ""} onRetry={event.reload} /> : null}
      {item ? (
        <>
          <PageHead
            title={item.title}
            subtitle={`${item.code} · ${format_date(item.event_date)} · ${format_time_of_day(item.start_time)} to ${format_time_of_day(item.end_time)}`}
            actions={<><StatusTag value={item.status} /><Link href="/admin/events" className="button button_text">{format_text("Back")}</Link></>}
          />
          <div className="card">
            <SectionHead title="Event Controls" note={<StatusTag value={item.registration_state} label={STATUS_LABELS[item.registration_state]} />} />
            <dl className="meta_list">
              <div><dt>{format_text("Category")}</dt><dd>{item.category}</dd></div>
              <div><dt>{format_text("Venue")}</dt><dd title={item.venue}>{item.venue}</dd></div>
              <div><dt>{format_text("Tickets")}</dt><dd>{format_number(item.tickets_taken)} of {format_number(item.max_tickets)}</dd></div>
              <div><dt>{format_text("Booths")}</dt><dd>{item.booth_count}</dd></div>
              <div><dt>{format_text("Claim Window")}</dt><dd>{item.claim_window_minutes} {format_text("Minutes")}</dd></div>
              <div><dt>{format_text("Registration Opens")}</dt><dd>{format_date_time(item.registration_opens_at)}</dd></div>
              <div><dt>{format_text("Registration Closes")}</dt><dd>{format_date_time(item.registration_closes_at)}</dd></div>
              <div><dt>{format_text("Waiver")}</dt><dd>{item.requires_waiver ? "Required" : "Not Required"}</dd></div>
            </dl>
            <Row>
              <Button icon="edit" disabled={item.status === "closed" || item.status === "cancelled"} title={item.status === "closed" || item.status === "cancelled" ? "Closed or cancelled events cannot be edited." : undefined} onClick={() => set_edit_open(true)}>Edit Event</Button>
              {NEXT_STATUS[item.status].map((next) => (
                <Button key={next.status} variant={next.danger ? "danger" : "primary"} onClick={() => set_status_target(next)}>{next.label}</Button>
              ))}
            </Row>
          </div>

          <div className="stat_grid">
            <div className="stat_card"><span className="muted">{format_text("Tickets")}</span><span className="stat_value">{tickets_total}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Joined")}</span><span className="stat_value">{count(summary.data?.tickets, "joined")}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Waiting")}</span><span className="stat_value">{count(summary.data?.queue, "waiting")}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Claimed")}</span><span className="stat_value">{count(summary.data?.queue, "claimed")}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Expired")}</span><span className="stat_value">{count(summary.data?.queue, "expired")}</span></div>
          </div>

          <div className="table_row">
          <div className="table_cell">
            <SectionHead title="Booths" note={booths.data?.booths.length} />
            {booths.status === "loading" ? <Skeleton rows={3} /> : null}
            {booths.status === "error" ? <ErrorState message={booths.error?.message ?? ""} onRetry={booths.reload} /> : null}
            {booths.status === "success" && (booths.data?.booths.length ?? 0) === 0 ? <EmptyState icon="booth" title="No Booths" body="Edit the event to give it booths." /> : null}
            {booths.status === "success" && (booths.data?.booths.length ?? 0) > 0 ? (
              <TableWrapper label="Booths">
                <table>
                  <thead>
                    <tr>
                      <th data-align="center">No.</th>
                      <th>Name</th>
                      <th>Staff</th>
                      <th data-align="center">Status</th>
                      <th data-align="center">Now Serving</th>
                      <th data-align="center">Waiting</th>
                      <th data-align="center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {booths.data!.booths.map((booth) => (
                      <tr key={booth.id}>
                        <td data-align="center" data-numeric>{booth.number}</td>
                        <td>{booth.name}</td>
                        <td>{booth.staff_user_id ? full_name(booth.staff_first_name, booth.staff_last_name) : "None"}</td>
                        <td data-align="center"><StatusTag value={booth.status} /></td>
                        <td data-align="center">{format_queue_number(booth.serving_queue_number)}</td>
                        <td data-align="center" data-numeric>{booth.waiting_count}</td>
                        <td data-align="center">
                          <span className="table_actions">
                            <IconButton icon="edit" label="Edit Booth" onClick={() => set_booth_edit(booth)} />
                            <IconButton icon={booth.status === "open" ? "x" : "check"} label={booth.status === "open" ? "Close Booth" : "Open Booth"} disabled={busy || booth.serving_queue_number !== null && booth.status === "open"} reason="Finish the current ticket first" onClick={() => void toggle_booth(booth)} />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrapper>
            ) : null}
          </div>

          <div className="table_cell">
            <SectionHead title="Live Queue" note={queue.data?.queue.length} />
            {queue.status === "loading" ? <Skeleton rows={3} /> : null}
            {queue.status === "error" ? <ErrorState message={queue.error?.message ?? ""} onRetry={queue.reload} /> : null}
            {queue.status === "success" ? <QueueTable rows={queue.data?.queue ?? []} on_remove={(row) => void remove_entry(row)} /> : null}
          </div>
          </div>

          <div className="page_block">
            <SectionHead title="Activity" />
            {activity.status === "loading" ? <Skeleton rows={3} /> : null}
            {activity.status === "error" ? <ErrorState message={activity.error?.message ?? ""} onRetry={activity.reload} /> : null}
            {activity.status === "success" && (activity.data?.activity.length ?? 0) === 0 ? <EmptyState icon="clock" title="No Activity Yet" /> : null}
            {activity.status === "success" && (activity.data?.activity.length ?? 0) > 0 ? (
              <TableWrapper label="Activity">
                <table>
                  <thead>
                    <tr>
                      <th data-align="center">Time</th>
                      <th>Action</th>
                      <th data-align="center">Ticket</th>
                      <th>Detail</th>
                      <th>By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activity.data!.activity.map((row) => (
                      <tr key={row.id}>
                        <td data-align="center" data-numeric>{format_date_time(row.created_at)}</td>
                        <td>{ACTION_LABELS[row.action] ?? format_text(row.action.replace(/_/g, " "))}</td>
                        <td data-align="center">{row.ticket_number ?? "None"}</td>
                        <td title={row.detail ?? ""}>{row.detail ?? "None"}</td>
                        <td>{row.actor_first_name ? full_name(row.actor_first_name, row.actor_last_name) : "System"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrapper>
            ) : null}
          </div>

          {item.status === "closed" || item.status === "cancelled" ? <Banner kind="info">This event is final. Its booths are free for other events.</Banner> : null}

          {edit_open ? (
            <EventForm
              key={`edit_${item.id}`}
              open
              initial={item}
              onClose={() => set_edit_open(false)}
              onSaved={() => {
                set_edit_open(false);
                refresh_all();
              }}
            />
          ) : null}
          {booth_edit ? (
            <BoothEditor
              key={booth_edit.id}
              booth={booth_edit}
              staff={staff.data?.users ?? []}
              onClose={() => set_booth_edit(null)}
              onSaved={() => {
                set_booth_edit(null);
                booths.reload();
              }}
            />
          ) : null}
          <ConfirmDialog
            open={Boolean(status_target)}
            title={status_target?.label ?? "Change Status"}
            message={status_target?.status === "cancelled" ? "All tickets will be cancelled and the queue will be cleared." : status_target?.status === "closed" ? "Unclaimed tickets will expire and the queue will be cleared." : `The event will move to ${status_target?.status ?? ""}.`}
            action_label={status_target?.label ?? "Confirm"}
            danger={status_target?.danger}
            loading={busy}
            onClose={() => set_status_target(null)}
            onConfirm={() => status_target && void change_status(status_target.status)}
          />
        </>
      ) : null}
    </AppLayout>
  );
}
