import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { Skeleton } from "@/components/common/skeleton";
import { TicketCard } from "@/components/feature/ticket_card";
import { AppLayout } from "@/layouts/app_layout";
import { api_get } from "@/services/api_service";
import { POLL_MS } from "@/config/app_config";
import { use_async_data } from "@/shared/hooks/use_async_data";
import Link from "next/link";
import { format_text } from "@/shared/utils/format_text";
import type { Ticket } from "@/types/models";

const DONE = ["claimed", "expired", "cancelled"];

export default function TicketsPage() {
  const tickets = use_async_data((signal) => api_get<{ tickets: Ticket[] }>("/tickets/mine", signal), [], POLL_MS);
  const list = tickets.data?.tickets ?? [];
  const active = list.filter((item) => !DONE.includes(item.status));
  const past = list.filter((item) => DONE.includes(item.status));

  return (
    <AppLayout roles={["participant"]}>
      <PageHead title="My Queue" subtitle="Your place in line, updated live." />
      {tickets.status === "loading" ? <Skeleton rows={3} height="10rem" /> : null}
      {tickets.status === "error" ? <ErrorState message={tickets.error?.message ?? ""} onRetry={tickets.reload} /> : null}
      {tickets.status === "success" && list.length === 0 ? (
        <EmptyState icon="ticket" title="Not In Any Queue" body="Register for an event to get a ticket. Your queue number comes when you finish." action={<Link href="/events" className="button button_primary">{format_text("Browse Events")}</Link>} />
      ) : null}
      {active.length > 0 ? (
        <div className="page_block">
          <SectionHead title="Active" note={active.length} />
          <div className="event_grid">{active.map((item) => <div key={item.id} className="grid_cell"><TicketCard ticket={item} on_changed={tickets.reload} /></div>)}</div>
        </div>
      ) : null}
      {past.length > 0 ? (
        <div className="page_block">
          <SectionHead title="History" note={past.length} />
          <div className="event_grid">{past.map((item) => <div key={item.id} className="grid_cell"><TicketCard ticket={item} on_changed={tickets.reload} /></div>)}</div>
        </div>
      ) : null}
    </AppLayout>
  );
}
