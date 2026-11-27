import { format_datetime } from "@/shared/utils/formatters";
import type { Ticket } from "@/types/api";
import { DetailList } from "./detail_list";
import { StatusTag } from "./status_tag";

export function TicketSlip({ ticket }: { ticket: Ticket }) {
  return (
    <div className="receipt">
      <div className="total_line"><span>{ticket.ticket_no}</span><StatusTag status={ticket.status} /></div>
      <DetailList
        items={[
          ["Plate Number", ticket.plate_number],
          ["Vehicle Type", ticket.vehicle_type_name],
          ["Level", ticket.level_name],
          ["Area", ticket.area_name],
          ["Slot", ticket.slot_code],
          ["Entry Time", format_datetime(ticket.entry_at)],
          ["Driver", ticket.driver_name],
          ["Contact", ticket.contact_number],
          ["Issued By", ticket.issued_by_name],
          ["Notes", ticket.notes],
        ]}
      />
    </div>
  );
}
