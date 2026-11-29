import Link from "next/link";
import { Row } from "@/components/common/row";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { Skeleton } from "@/components/common/skeleton";
import { EventCard } from "@/components/feature/event_card";
import { APP_NAME, APP_TAGLINE } from "@/config/app_config";
import { PublicLayout } from "@/layouts/public_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";
import type { EventItem } from "@/types/models";

export default function LandingPage() {
  const { user, ready } = use_auth();
  const router = useRouter();
  const events = use_async_data((signal) => api_get<{ events: EventItem[] }>("/events", signal), []);

  useEffect(() => {
    if (ready && user) void router.replace("/home");
  }, [ready, user, router]);

  const open_events = (events.data?.events ?? []).filter((item) => item.status === "open" || item.status === "running");

  return (
    <PublicLayout>
      <section className="hero">
        <h1>{APP_NAME}</h1>
        <p className="muted">{format_text(APP_TAGLINE)}</p>
        <div className="hero_actions"><Row>
          <Link href="/login" className="button button_primary">{format_text("Log In")}</Link>
          <Link href="/signup" className="button">{format_text("Sign Up")}</Link>
        </Row></div>
      </section>
      <section className="page_block" aria-label="Open Events">
        <h2>{format_text("Open Events")}</h2>
        {events.status === "loading" ? <Skeleton rows={2} height="12rem" /> : null}
        {events.status === "error" ? <ErrorState message={events.error?.message ?? ""} onRetry={events.reload} /> : null}
        {events.status === "success" && open_events.length === 0 ? <EmptyState icon="calendar" title="No Open Events" body="Check back soon for new events." /> : null}
        {events.status === "success" && open_events.length > 0 ? (
          <div className="event_grid">
            {open_events.map((item) => <EventCard key={item.id} event={item} href={`/events/${item.id}`} />)}
          </div>
        ) : null}
      </section>
      <p className="muted"><Link href="/board">{format_text("Open Live Board")}</Link></p>
    </PublicLayout>
  );
}
