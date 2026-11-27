import Link from "next/link";
import { Marquee } from "@/components/common/marquee";
import { StatusTag } from "@/components/common/status_tag";
import { Icon } from "@/components/common/icon";
import { format_date, format_number, format_time_of_day } from "@/shared/utils/formatters";
import { format_text } from "@/shared/utils/format_text";
import { STATUS_LABELS } from "@/shared/utils/form_utils";
import type { EventItem } from "@/types/models";

export function EventCard({ event, href }: { event: EventItem; href: string }) {
  return (
    <article className="event_card">
      <div className="card_row">
        <Marquee text={format_text(event.title)} />
        <StatusTag value={event.status} />
      </div>
      <p className="muted">{format_text(event.category)}</p>
      {event.description ? <p className="event_card_desc">{event.description}</p> : null}
      <dl className="meta_list">
        <div><dt><Icon name="calendar" size={14} /> {format_text("Date")}</dt><dd>{format_date(event.event_date)}</dd></div>
        <div><dt><Icon name="clock" size={14} /> {format_text("Time")}</dt><dd>{format_time_of_day(event.start_time)} to {format_time_of_day(event.end_time)}</dd></div>
        <div><dt><Icon name="flag" size={14} /> {format_text("Venue")}</dt><dd title={event.venue}>{event.venue}</dd></div>
        <div><dt><Icon name="ticket" size={14} /> {format_text("Tickets Left")}</dt><dd>{format_number(event.tickets_left)} of {format_number(event.max_tickets)}</dd></div>
      </dl>
      <div className="card_row">
        <StatusTag value={event.registration_state} label={STATUS_LABELS[event.registration_state]} />
        <Link href={href} className="button button_primary">{format_text("View Event")}</Link>
      </div>
    </article>
  );
}
