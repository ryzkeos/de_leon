import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Skeleton } from "@/components/common/skeleton";
import { EventCard } from "@/components/feature/event_card";
import { AppLayout } from "@/layouts/app_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import type { EventItem } from "@/types/models";

const ORDER: Record<string, number> = { open: 0, running: 1, finished: 2, draft: 3, closed: 4, cancelled: 5 };

export default function EventsPage() {
  const events = use_async_data((signal) => api_get<{ events: EventItem[] }>("/events", signal), []);
  const list = [...(events.data?.events ?? [])].sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9));

  return (
    <AppLayout>
      <PageHead title="Events" subtitle="Pick an event and get your ticket." />
      {events.status === "loading" ? <Skeleton rows={3} height="12rem" /> : null}
      {events.status === "error" ? <ErrorState message={events.error?.message ?? ""} onRetry={events.reload} /> : null}
      {events.status === "success" && list.length === 0 ? <EmptyState icon="calendar" title="No Events Yet" body="New events will show here." /> : null}
      {events.status === "success" && list.length > 0 ? (
        <div className="event_grid">
          {list.map((item) => <EventCard key={item.id} event={item} href={`/events/${item.id}`} />)}
        </div>
      ) : null}
    </AppLayout>
  );
}
