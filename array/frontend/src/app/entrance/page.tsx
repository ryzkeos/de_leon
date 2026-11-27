"use client";
import { useMemo, useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { Modal } from "@/components/common/modal";
import { PageHead } from "@/components/common/page_head";
import { SelectField } from "@/components/common/select_field";
import { TextField } from "@/components/common/text_field";
import { TicketSlip } from "@/components/common/ticket_slip";
import { use_toast } from "@/components/common/toast";
import { Banner } from "@/components/common/banner";
import { api_data } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { use_vehicle_types } from "@/shared/hooks/use_vehicle_types";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_number } from "@/shared/utils/formatters";
import type { Overview, Ticket } from "@/types/api";

function EntranceForm() {
  const toast = use_toast();
  const types = use_vehicle_types();
  const overview = use_async_data((signal) => api_data<Overview>("/parking/overview", { signal }), []);
  const [plate, set_plate] = useState("");
  const [type_id, set_type_id] = useState("");
  const [level_id, set_level_id] = useState("");
  const [driver, set_driver] = useState("");
  const [contact, set_contact] = useState("");
  const [notes, set_notes] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const [ticket, set_ticket] = useState<Ticket | null>(null);

  const free_by_type = useMemo(() => {
    const map = new Map<number, number>();
    overview.data?.levels.filter((l) => l.is_active).forEach((l) => l.areas.forEach((a) => map.set(a.vehicle_type_id, (map.get(a.vehicle_type_id) ?? 0) + a.available)));
    return map;
  }, [overview.data]);

  const type_options = (types.data ?? []).filter((t) => t.is_active).map((t) => ({ value: String(t.id), label: `${t.name} (${format_number(free_by_type.get(t.id) ?? 0)} Free)` }));
  const level_options = (overview.data?.levels ?? []).filter((l) => l.is_active).map((l) => ({ value: String(l.id), label: l.name }));
  const no_slot = type_id !== "" && (free_by_type.get(Number(type_id)) ?? 0) === 0 && overview.status === "success";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (plate.trim().length < 2) next.plate_number = "Enter The Plate Number";
    if (!type_id) next.vehicle_type_id = "Choose A Vehicle Type";
    set_errors(next);
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      const created = await api_data<Ticket>("/tickets", {
        method: "POST",
        body: { plate_number: plate, vehicle_type_id: Number(type_id), level_id: level_id ? Number(level_id) : null, driver_name: driver, contact_number: contact, notes },
      });
      set_ticket(created);
      set_plate(""); set_driver(""); set_contact(""); set_notes("");
      overview.reload();
    } catch (error) {
      apply_api_error(error, set_errors, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  return (
    <>
      <PageHead title="Entrance" subtitle="Issue a ticket and assign a slot." />
      <form className="card" onSubmit={submit} noValidate>
        {no_slot && <Banner kind="warning">No free slot for this vehicle type. Choose another type or wait for an exit.</Banner>}
        <div className="form_row">
          <TextField label="Plate Number" value={plate} onChange={(v) => set_plate(v.toUpperCase())} error={errors.plate_number} maxLength={12} autoCapitalize="characters" autoComplete="off" />
          <SelectField label="Vehicle Type" value={type_id} onChange={set_type_id} options={type_options} error={errors.vehicle_type_id} />
          <SelectField label="Preferred Level" value={level_id} onChange={set_level_id} options={level_options} placeholder="Any Level" error={errors.level_id} />
        </div>
        <div className="form_row">
          <TextField label="Driver Name" value={driver} onChange={set_driver} error={errors.driver_name} maxLength={120} autoComplete="off" />
          <TextField label="Contact Number" value={contact} onChange={set_contact} error={errors.contact_number} inputMode="tel" maxLength={20} autoComplete="off" />
          <TextField label="Notes" value={notes} onChange={set_notes} error={errors.notes} maxLength={120} autoComplete="off" />
        </div>
        <div className="form_actions"><Button type="submit" variant="primary" icon="ticket" loading={busy} disabled={no_slot} title={no_slot ? "No free slot for this vehicle type" : undefined}>Issue Ticket</Button></div>
      </form>
      <Modal open={ticket !== null} title="Ticket Issued" onClose={() => set_ticket(null)} footer={<><Button icon="printer" onClick={() => window.print()} grow>Print</Button><Button variant="primary" onClick={() => set_ticket(null)} grow>Done</Button></>}>
        {ticket && <TicketSlip ticket={ticket} />}
      </Modal>
    </>
  );
}

export default function EntrancePage() {
  return <RoleGuard><EntranceForm /></RoleGuard>;
}
