import { useState } from "react";
import { Button } from "@/components/common/button";
import { CheckboxField } from "@/components/common/checkbox_field";
import { Modal } from "@/components/common/modal";
import { DateField } from "@/components/common/date_field";
import { DateTimeField } from "@/components/common/date_time_field";
import { TextField } from "@/components/common/text_field";
import { TimeField } from "@/components/common/time_field";
import { use_toast } from "@/components/common/toast";
import { api_patch, api_post } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/form_utils";
import { from_local_input, to_local_input } from "@/shared/utils/formatters";
import type { EventItem } from "@/types/models";

interface EventFormProps {
  open: boolean;
  initial: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

function initial_values(event: EventItem | null) {
  return {
    code: event?.code ?? "",
    title: event?.title ?? "",
    category: event?.category ?? "",
    description: event?.description ?? "",
    venue: event?.venue ?? "",
    event_date: event?.event_date ?? "",
    start_time: event?.start_time ?? "",
    end_time: event?.end_time ?? "",
    registration_opens_at: to_local_input(event?.registration_opens_at),
    registration_closes_at: to_local_input(event?.registration_closes_at),
    max_tickets: String(event?.max_tickets ?? ""),
    booth_count: String(event?.booth_count ?? ""),
    claim_window_minutes: String(event?.claim_window_minutes ?? "60"),
    requires_waiver: event?.requires_waiver ?? false,
    waiver_text: event?.waiver_text ?? "",
  };
}

export function EventForm({ open, initial, onClose, onSaved }: EventFormProps) {
  const toast = use_toast();
  const [values, set_values] = useState(() => initial_values(initial));
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  function set<K extends keyof typeof values>(key: K) {
    return (value: (typeof values)[K]) => set_values((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    set_busy(true);
    set_errors({});
    const payload = {
      ...values,
      code: values.code.trim(),
      registration_opens_at: from_local_input(values.registration_opens_at),
      registration_closes_at: from_local_input(values.registration_closes_at),
      max_tickets: values.max_tickets === "" ? undefined : Number(values.max_tickets),
      booth_count: values.booth_count === "" ? undefined : Number(values.booth_count),
      claim_window_minutes: values.claim_window_minutes === "" ? undefined : Number(values.claim_window_minutes),
      waiver_text: values.requires_waiver ? values.waiver_text : null,
    };
    try {
      const result = initial
        ? await api_patch<{ event: EventItem }>(`/events/${initial.id}`, payload)
        : await api_post<{ event: EventItem }>("/events", payload);
      toast(initial ? "Event saved." : "Event created.");
      onSaved(result.event);
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <Modal
      open={open}
      title={initial ? "Edit Event" : "New Event"}
      onClose={onClose}
      wide
      footer={<><Button onClick={onClose} disabled={busy} grow>Cancel</Button><Button variant="primary" type="submit" form="event_form" loading={busy} grow>{initial ? "Save Changes" : "Create Event"}</Button></>}
    >
      <form id="event_form" className="form_grid" onSubmit={(event) => void submit(event)} noValidate>
        <TextField label="Event Code" value={values.code} onChange={set("code")} error={errors.code} maxLength={8} autoCapitalize="characters" />
        <TextField label="Category" value={values.category} onChange={set("category")} error={errors.category} />
        <TextField className="field_wide" label="Title" value={values.title} onChange={set("title")} error={errors.title} />
        <TextField className="field_wide" label="Venue" value={values.venue} onChange={set("venue")} error={errors.venue} />
        <DateField label="Event Date" min_year={new Date().getFullYear() - 1} max_year={new Date().getFullYear() + 10} clearable={false} value={values.event_date} onChange={set("event_date")} error={errors.event_date} />
        <TimeField label="Start Time" value={values.start_time} onChange={set("start_time")} error={errors.start_time} />
        <TimeField label="End Time" value={values.end_time} onChange={set("end_time")} error={errors.end_time} />
        <DateTimeField label="Registration Opens" value={values.registration_opens_at} onChange={set("registration_opens_at")} error={errors.registration_opens_at} />
        <DateTimeField label="Registration Closes" value={values.registration_closes_at} onChange={set("registration_closes_at")} error={errors.registration_closes_at} />
        <TextField label="Max Tickets" type="number" inputMode="numeric" value={values.max_tickets} onChange={set("max_tickets")} error={errors.max_tickets} />
        <TextField label="Booths For This Event" type="number" inputMode="numeric" value={values.booth_count} onChange={set("booth_count")} error={errors.booth_count} />
        <TextField label="Claim Window (Minutes)" type="number" inputMode="numeric" value={values.claim_window_minutes} onChange={set("claim_window_minutes")} error={errors.claim_window_minutes} />
        <TextField className="field_wide" label="Description" multiline rows={3} value={values.description} onChange={set("description")} error={errors.description} />
        <CheckboxField label="Participants must accept a waiver" checked={values.requires_waiver} onChange={set("requires_waiver")} />
        {values.requires_waiver ? (
          <TextField className="field_wide" label="Waiver Text" multiline rows={4} value={values.waiver_text} onChange={set("waiver_text")} error={errors.waiver_text} />
        ) : null}
      </form>
    </Modal>
  );
}
