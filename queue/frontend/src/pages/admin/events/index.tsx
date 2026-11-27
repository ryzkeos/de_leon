import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { EventForm } from "@/components/feature/event_form";
import { AppLayout } from "@/layouts/app_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_date, format_number, format_time_of_day } from "@/shared/utils/formatters";
import { format_text } from "@/shared/utils/format_text";
import type { EventItem, SettingsInfo } from "@/types/models";

export default function AdminEventsPage() {
  const events = use_async_data((signal) => api_get<{ events: EventItem[] }>("/events", signal), []);
  const settings = use_async_data((signal) => api_get<{ settings: SettingsInfo }>("/settings", signal), []);
  const [form_open, set_form_open] = useState(false);

  return (
    <AppLayout roles={["admin"]}>
      <PageHead
        title="Manage Events"
        subtitle={settings.data ? `${settings.data.settings.free_booths} of ${settings.data.settings.total_booths} booths are free.` : "Create events and give them booths."}
        actions={<Button variant="primary" icon="plus" onClick={() => set_form_open(true)}>New Event</Button>}
      />
      {events.status === "loading" ? <Skeleton rows={5} /> : null}
      {events.status === "error" ? <ErrorState message={events.error?.message ?? ""} onRetry={events.reload} /> : null}
      {events.status === "success" && (events.data?.events.length ?? 0) === 0 ? (
        <EmptyState icon="calendar" title="No Events Yet" body="Create the first event to start taking tickets." action={<Button variant="primary" icon="plus" onClick={() => set_form_open(true)}>New Event</Button>} />
      ) : null}
      {events.status === "success" && (events.data?.events.length ?? 0) > 0 ? (
        <TableWrapper label="Events">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th data-align="center">Code</th>
                <th data-align="center">Date</th>
                <th data-align="center">Time</th>
                <th data-align="center">Status</th>
                <th data-align="center">Tickets</th>
                <th data-align="center">Booths</th>
                <th data-align="center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.data!.events.map((item) => (
                <tr key={item.id}>
                  <td title={item.title}>{format_text(item.title)}</td>
                  <td data-align="center">{item.code}</td>
                  <td data-align="center" data-numeric>{format_date(item.event_date)}</td>
                  <td data-align="center" data-numeric>{format_time_of_day(item.start_time)}</td>
                  <td data-align="center"><StatusTag value={item.status} /></td>
                  <td data-align="center" data-numeric>{format_number(item.tickets_taken)} / {format_number(item.max_tickets)}</td>
                  <td data-align="center" data-numeric>{item.booth_count}</td>
                  <td data-align="center"><Link href={`/admin/events/${item.id}`} className="button button_text">{format_text("Manage")}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      ) : null}
      {form_open ? (
        <EventForm
          key="new_event"
          open
          initial={null}
          onClose={() => set_form_open(false)}
          onSaved={() => {
            set_form_open(false);
            events.reload();
            settings.reload();
          }}
        />
      ) : null}
    </AppLayout>
  );
}
