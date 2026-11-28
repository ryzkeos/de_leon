import Link from "next/link";
import { Row } from "@/components/common/row";
import { useRouter } from "next/router";
import { useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { use_toast } from "@/components/common/toast";
import { TicketCard } from "@/components/feature/ticket_card";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, api_post } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { error_message, STATUS_LABELS } from "@/shared/utils/form_utils";
import { format_date, format_date_time, format_number, format_time_of_day } from "@/shared/utils/formatters";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";
import type { EventItem, Ticket } from "@/types/models";

export default function EventDetailPage() {
  const router = useRouter();
  const { user } = use_auth();
  const toast = use_toast();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const [busy, set_busy] = useState(false);

  const event = use_async_data((signal) => (id ? api_get<{ event: EventItem }>(`/events/${id}`, signal) : Promise.reject(new DOMException("wait", "AbortError"))), [id]);
  const mine = use_async_data(
    (signal) => (user?.role === "participant" ? api_get<{ tickets: Ticket[] }>("/tickets/mine", signal) : Promise.resolve({ tickets: [] as Ticket[] })),
    [user?.role],
    8000,
  );

  const item = event.data?.event ?? null;
  const ticket = (mine.data?.tickets ?? []).find((entry) => String(entry.event_id) === id && !["cancelled", "expired"].includes(entry.status));

  async function register() {
    if (!item) return;
    set_busy(true);
    try {
      await api_post("/tickets", { event_id: item.id });
      toast("Ticket issued. Finish your registration next.");
      mine.reload();
      event.reload();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  return (
    <AppLayout>
      {event.status === "loading" ? <Skeleton rows={5} /> : null}
      {event.status === "error" ? <ErrorState message={event.error?.message ?? ""} onRetry={event.reload} /> : null}
      {item ? (
        <>
          <PageHead
            title={item.title}
            subtitle={item.category}
            actions={
              <>
                <StatusTag value={item.status} />
                <Link href="/events" className="button button_text">{format_text("Back")}</Link>
              </>
            }
          />
          <div className="card">
            <SectionHead title="Event Details" note={<StatusTag value={item.registration_state} label={STATUS_LABELS[item.registration_state]} />} />
            {item.description ? <p>{item.description}</p> : null}
            <dl className="meta_list">
              <div><dt>{format_text("Code")}</dt><dd>{item.code}</dd></div>
              <div><dt>{format_text("Date")}</dt><dd>{format_date(item.event_date)}</dd></div>
              <div><dt>{format_text("Time")}</dt><dd>{format_time_of_day(item.start_time)} to {format_time_of_day(item.end_time)}</dd></div>
              <div><dt>{format_text("Venue")}</dt><dd title={item.venue}>{item.venue}</dd></div>
              <div><dt>{format_text("Tickets Left")}</dt><dd>{format_number(item.tickets_left)} of {format_number(item.max_tickets)}</dd></div>
              <div><dt>{format_text("Registration Opens")}</dt><dd>{format_date_time(item.registration_opens_at)}</dd></div>
              <div><dt>{format_text("Registration Closes")}</dt><dd>{format_date_time(item.registration_closes_at)}</dd></div>
              <div><dt>{format_text("Claim Window")}</dt><dd>{item.claim_window_minutes} {format_text("Minutes")}</dd></div>
            </dl>
          </div>
          {user?.role === "participant" ? (
            ticket ? (
              <div className="page_block">
                <SectionHead title="Your Ticket" />
                <TicketCard ticket={ticket} show_event_link={false} on_changed={() => { mine.reload(); event.reload(); }} />
              </div>
            ) : item.registration_state === "open" ? (
              <div className="card">
                <SectionHead title="Register" />
                <p className="muted">{format_text("You need a complete profile to get a ticket.")}</p>
                <Row>
                  <Button variant="primary" icon="ticket" loading={busy} onClick={() => void register()}>Get Ticket</Button>
                  <Link href="/profile" className="button">{format_text("Edit Profile")}</Link>
                </Row>
              </div>
            ) : (
              <Banner kind="warning">{`${STATUS_LABELS[item.registration_state] ?? "Not Available"}: registration is not accepting tickets now.`}</Banner>
            )
          ) : null}
          {user?.role === "admin" ? (
            <Row><Link href={`/admin/events/${item.id}`} className="button button_primary">{format_text("Manage Event")}</Link></Row>
          ) : null}
        </>
      ) : null}
    </AppLayout>
  );
}
