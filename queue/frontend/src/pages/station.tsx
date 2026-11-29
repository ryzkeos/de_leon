import { useEffect, useMemo, useState } from "react";
import { Banner } from "@/components/common/banner";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { BoothCard } from "@/components/feature/booth_card";
import { QueueTable } from "@/components/feature/queue_table";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, api_post, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { error_message } from "@/shared/utils/form_utils";
import { format_queue_number, full_name } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { Booth, EventItem, QueueRow, Ticket } from "@/types/models";

const STATUS_OPTIONS = ["issued", "registered", "joined", "finished", "claimed", "expired", "cancelled"].map((value) => ({ value, label: value }));

export default function StationPage() {
  const { user } = use_auth();
  const toast = use_toast();
  const [event_id, set_event_id] = useState("");
  const [search, set_search] = useState("");
  const [debounced, set_debounced] = useState("");
  const [status, set_status] = useState("");
  const [queue_status, set_queue_status] = useState("");
  const [busy, set_busy] = useState(false);
  const [cancel_target, set_cancel_target] = useState<Ticket | null>(null);
  const [remove_target, set_remove_target] = useState<QueueRow | null>(null);

  const events = use_async_data((signal) => api_get<{ events: EventItem[] }>("/events", signal), []);
  const usable = useMemo(() => (events.data?.events ?? []).filter((item) => ["open", "running", "finished"].includes(item.status)), [events.data]);
  const selected = usable.find((item) => String(item.id) === event_id) ?? null;

  useEffect(() => {
    if (!event_id && usable.length > 0) set_event_id(String((usable.find((item) => item.status === "running") ?? usable[0])!.id));
  }, [usable, event_id]);

  useEffect(() => {
    const timer = window.setTimeout(() => set_debounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const booths = use_async_data((signal) => (event_id ? api_get<{ booths: Booth[] }>(`/events/${event_id}/booths`, signal) : Promise.resolve({ booths: [] as Booth[] })), [event_id], 6000);
  const queue = use_async_data((signal) => (event_id ? api_get<{ queue: QueueRow[] }>(`/events/${event_id}/queue`, signal) : Promise.resolve({ queue: [] as QueueRow[] })), [event_id], 6000);
  const tickets = use_async_data(
    (signal) => (event_id ? api_get<{ tickets: Ticket[]; total: number }>(`/tickets${query_string({ event_id, q: debounced, status, limit: 10 })}`, signal) : Promise.resolve({ tickets: [] as Ticket[], total: 0 })),
    [event_id, debounced, status],
    8000,
  );

  function refresh_all() {
    booths.reload();
    queue.reload();
    tickets.reload();
  }

  async function run(action: () => Promise<unknown>, message: string) {
    set_busy(true);
    try {
      await action();
      toast(message);
      refresh_all();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  const queue_rows = queue.data?.queue ?? [];
  const serving_by_booth = new Map(queue_rows.filter((row) => row.status === "serving" && row.booth_id).map((row) => [row.booth_id as number, row] as const));
  const booth_list = [...(booths.data?.booths ?? [])].sort((a, b) => Number(b.staff_user_id === user?.id) - Number(a.staff_user_id === user?.id) || a.number - b.number);
  const waiting_rows = queue_rows.filter((row) => row.status === "waiting");
  const visible_queue = queue_rows.filter((row) => !queue_status || row.status === queue_status);
  const can_act = (booth: Booth) => user?.role === "admin" || booth.staff_user_id === user?.id;
  const booth_by_id = new Map(booth_list.map((booth) => [booth.id, booth] as const));

  return (
    <AppLayout roles={["staff", "admin"]}>
      <PageHead title="Queue Desk" subtitle="Check in, finish, and call the next number." />
      {events.status === "loading" ? <Skeleton rows={2} /> : null}
      {events.status === "error" ? <ErrorState message={events.error?.message ?? ""} onRetry={events.reload} /> : null}
      {events.status === "success" && usable.length === 0 ? <EmptyState icon="calendar" title="No Active Events" body="Events that are open, running, or finished appear here." /> : null}
      {usable.length > 0 ? (
        <>
          <div className="filter_row">
            <SelectField label="Event" value={event_id} onChange={set_event_id} options={usable.map((item) => ({ value: String(item.id), label: `${item.title} (${item.status})` }))} />
          </div>
          {selected && selected.status !== "running" ? <Banner kind="warning">{selected.status === "open" ? "This event has not started. Check in opens when it is running." : "This event is finished. You can still finish late tickets and serve the queue."}</Banner> : null}

          <div className="page_block">
            <SectionHead title="Booth Queues" note={booth_list.length} />
            {booths.status === "loading" ? <Skeleton rows={2} height="10rem" /> : null}
            {booths.status === "error" ? <ErrorState message={booths.error?.message ?? ""} onRetry={booths.reload} /> : null}
            {booths.status === "success" && booth_list.length === 0 ? <EmptyState icon="booth" title="No Booths" body="Ask an admin to give this event booths." /> : null}
            <div className="event_grid">
              {booth_list.map((booth) => (
                <div key={booth.id} className="grid_cell">
                  <BoothCard
                    booth={booth}
                    serving={serving_by_booth.get(booth.id)}
                    next_up={waiting_rows.slice(0, 3)}
                    waiting_count={waiting_rows.length}
                    allowed={can_act(booth)}
                    busy={busy}
                    on_call={() => void run(() => api_post(`/booths/${booth.id}/call_next`), "Ticket called.")}
                    on_claim={(entry_id) => void run(() => api_post(`/queue/${entry_id}/complete`), "Ticket claimed.")}
                    on_skip={(entry_id) => void run(() => api_post(`/queue/${entry_id}/skip`), "Ticket skipped.")}
                    on_toggle={() => void run(() => api_post(`/booths/${booth.id}/status`, { status: booth.status === "open" ? "closed" : "open" }), booth.status === "open" ? "Booth closed." : "Booth opened.")}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="table_row">
          <div className="table_cell">
            <SectionHead title="Find Ticket" note={tickets.data ? `${tickets.data.total}` : undefined} />
            <div className="filter_row">
              <TextField label="Search Ticket Or Name" type="search" value={search} onChange={set_search} />
              <SelectField label="Status" value={status} onChange={set_status} options={STATUS_OPTIONS} placeholder="All" />
            </div>
            {tickets.status === "loading" ? <Skeleton rows={4} /> : null}
            {tickets.status === "error" ? <ErrorState message={tickets.error?.message ?? ""} onRetry={tickets.reload} /> : null}
            {tickets.status === "success" && (tickets.data?.tickets.length ?? 0) === 0 ? <EmptyState icon="ticket" title="No Tickets Found" body="Try another search." /> : null}
            {tickets.status === "success" && (tickets.data?.tickets.length ?? 0) > 0 ? (
              <TableWrapper label="Tickets">
                <table>
                  <thead>
                    <tr>
                      <th>Ticket</th>
                      <th>Name</th>
                      <th data-align="center">Status</th>
                      <th data-align="center">Queue</th>
                      <th data-align="center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.data!.tickets.map((ticket) => {
                      const name = full_name(ticket.owner.first_name, ticket.owner.last_name);
                      const in_queue = ticket.queue ? ["waiting", "serving"].includes(ticket.queue.status) : false;
                      const running = ticket.event.status === "running";
                      const can_finish = ticket.event.status === "running" || ticket.event.status === "finished";
                      return (
                        <tr key={ticket.id}>
                          <td>{ticket.number}</td>
                          <td title={name}>{name}</td>
                          <td data-align="center"><StatusTag value={ticket.status} /></td>
                          <td data-align="center">{in_queue && ticket.queue ? `${format_queue_number(ticket.queue.queue_number)}${ticket.queue.booth_number ? `, Booth ${ticket.queue.booth_number}` : ", In Line"}` : "None"}</td>
                          <td data-align="center">
                            <span className="table_actions">
                              {ticket.status === "registered" ? <IconButton icon="check" label="Check In" disabled={!running || busy} reason="The event is not running" onClick={() => void run(() => api_post(`/tickets/${ticket.id}/check_in`), "Ticket joined.")} /> : null}
                              {ticket.status === "joined" ? <IconButton icon="flag" label="Mark Finished" disabled={!can_finish || busy} reason="The event is not running" onClick={() => void run(() => api_post(`/tickets/${ticket.id}/finish`), "Ticket queued.")} /> : null}
                              {ticket.status === "finished" && !in_queue ? <IconButton icon="refresh" label="Put Back In Queue" disabled={busy} onClick={() => void run(() => api_post(`/tickets/${ticket.id}/requeue`), "Ticket queued.")} /> : null}
                              {["issued", "registered", "joined", "finished"].includes(ticket.status) ? <IconButton icon="x" label="Cancel Ticket" danger disabled={busy} onClick={() => set_cancel_target(ticket)} /> : null}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableWrapper>
            ) : null}
          </div>

          <div className="table_cell">
            <SectionHead title="Live Queue" note={queue_rows.length} />
            <div className="filter_row">
              <SelectField label="Status" value={queue_status} onChange={set_queue_status} options={[{ value: "waiting", label: "Waiting" }, { value: "serving", label: "Serving" }]} placeholder="All" />
            </div>
            {queue.status === "loading" ? <Skeleton rows={4} /> : null}
            {queue.status === "error" ? <ErrorState message={queue.error?.message ?? ""} onRetry={queue.reload} /> : null}
            {queue.status === "success" ? (
              <QueueTable
                rows={visible_queue}
                on_remove={set_remove_target}
                can_remove={(row) => user?.role === "admin" || row.booth_id === null || booth_by_id.get(row.booth_id)?.staff_user_id === user?.id}
              />
            ) : null}
          </div>
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={Boolean(cancel_target)}
        title="Cancel Ticket"
        message={`Ticket ${cancel_target?.number ?? ""} will be cancelled and leave the queue.`}
        action_label="Cancel Ticket"
        danger
        loading={busy}
        onClose={() => set_cancel_target(null)}
        onConfirm={() => {
          const target = cancel_target;
          set_cancel_target(null);
          if (target) void run(() => api_post(`/tickets/${target.id}/cancel`), "Ticket cancelled.");
        }}
      />
      <ConfirmDialog
        open={Boolean(remove_target)}
        title="Remove From Queue"
        message={`Ticket ${remove_target?.ticket_number ?? ""} will leave the queue. You can put it back later.`}
        action_label="Remove Ticket"
        danger
        loading={busy}
        onClose={() => set_remove_target(null)}
        onConfirm={() => {
          const target = remove_target;
          set_remove_target(null);
          if (target) void run(() => api_post(`/queue/${target.id}/remove`), "Ticket removed.");
        }}
      />
    </AppLayout>
  );
}
