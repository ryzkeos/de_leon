import Link from "next/link";
import { BackLink } from "@/components/common/back_link";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { PublicLayout } from "@/layouts/public_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";

interface BoardEvent {
  id: number;
  code: string;
  title: string;
  status: string;
}

export default function BoardIndexPage() {
  const { user } = use_auth();
  const events = use_async_data((signal) => api_get<{ events: BoardEvent[] }>("/board/events", signal), [], 10000);
  return (
    <PublicLayout>
      <PageHead title="Live Board" subtitle="Pick an event to see who is being served." actions={<BackLink href={user ? "/home" : "/"} label="Back" />} />
      {events.status === "loading" ? <Skeleton rows={3} /> : null}
      {events.status === "error" ? <ErrorState message={events.error?.message ?? ""} onRetry={events.reload} /> : null}
      {events.status === "success" && (events.data?.events.length ?? 0) === 0 ? <EmptyState icon="monitor" title="No Live Events" body="The board shows events that are running or finished." /> : null}
      {events.status === "success" && (events.data?.events.length ?? 0) > 0 ? (
        <div className="event_grid">
          {events.data!.events.map((item) => (
            <Link key={item.id} href={`/board/${item.id}`} className="event_card">
              <div className="card_row"><h2>{format_text(item.title)}</h2><StatusTag value={item.status} /></div>
              <span className="muted">{item.code}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </PublicLayout>
  );
}
