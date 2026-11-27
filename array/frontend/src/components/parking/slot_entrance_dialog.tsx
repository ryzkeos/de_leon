"use client";
import { useState } from "react";
import { Button } from "@/components/common/button";
import { DetailList } from "@/components/common/detail_list";
import { Modal } from "@/components/common/modal";
import { TextField } from "@/components/common/text_field";
import { TicketSlip } from "@/components/common/ticket_slip";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/error_utils";
import type { BoardArea, BoardLevel, BoardSlot, Ticket } from "@/types/api";

interface Props { slot: BoardSlot; area: BoardArea; level: BoardLevel; onClose: () => void; onChanged: () => void }

export function SlotEntranceDialog({ slot, area, level, onClose, onChanged }: Props) {
  const toast = use_toast();
  const [plate, set_plate] = useState("");
  const [driver, set_driver] = useState("");
  const [contact, set_contact] = useState("");
  const [notes, set_notes] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const [ticket, set_ticket] = useState<Ticket | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (plate.trim().length < 2) { set_errors({ plate_number: "Enter The Plate Number" }); return; }
    set_errors({});
    set_busy(true);
    try {
      set_ticket(await api_data<Ticket>("/tickets", { method: "POST", body: { plate_number: plate, vehicle_type_id: area.vehicle_type_id, slot_id: slot.id, driver_name: driver, contact_number: contact, notes } }));
      onChanged();
    } catch (error) {
      apply_api_error(error, set_errors, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  if (ticket) {
    return (
      <Modal open title="Ticket Issued" onClose={onClose} footer={<><Button icon="printer" onClick={() => window.print()}>Print</Button><Button variant="primary" onClick={onClose}>Done</Button></>}>
        <TicketSlip ticket={ticket} />
      </Modal>
    );
  }
  return (
    <Modal open title={`Entrance, Slot ${slot.code}`} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button type="submit" form="slot_entrance_form" variant="primary" icon="ticket" loading={busy}>Issue Ticket</Button></>}>
      <form id="slot_entrance_form" onSubmit={submit} noValidate>
        <DetailList items={[["Level", level.name], ["Area", area.name], ["Slot", slot.code], ["Vehicle Type", area.vehicle_type_name]]} />
        <div className="form_row" style={{ marginTop: "var(--space_4)" }}>
          <TextField label="Plate Number" value={plate} onChange={(v) => set_plate(v.toUpperCase())} error={errors.plate_number ?? errors.slot_id} maxLength={12} autoCapitalize="characters" autoComplete="off" />
          <TextField label="Driver Name" value={driver} onChange={set_driver} error={errors.driver_name} maxLength={120} autoComplete="off" />
        </div>
        <div className="form_row">
          <TextField label="Contact Number" value={contact} onChange={set_contact} error={errors.contact_number} inputMode="tel" maxLength={20} autoComplete="off" />
          <TextField label="Notes" value={notes} onChange={set_notes} error={errors.notes} maxLength={120} autoComplete="off" />
        </div>
      </form>
    </Modal>
  );
}
