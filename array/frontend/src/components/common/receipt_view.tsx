import { format_datetime, format_duration, format_money } from "@/shared/utils/formatters";
import { format_text } from "@/shared/utils/format_text";
import type { Receipt } from "@/types/api";
import { DetailList } from "./detail_list";

export function ReceiptView({ receipt }: { receipt: Receipt }) {
  return (
    <div className="receipt">
      <div className="total_line"><span>{receipt.receipt_no}</span><span>{format_money(receipt.amount_cents)}</span></div>
      <DetailList
        items={[
          ["Ticket", receipt.ticket_no],
          ["Plate Number", receipt.plate_number],
          ["Vehicle Type", receipt.vehicle_type_name],
          ["Location", `${receipt.level_name}, ${receipt.slot_code}`],
          ["Entry Time", format_datetime(receipt.entry_at)],
          ["Exit Time", format_datetime(receipt.exit_at)],
          ["Duration", format_duration(receipt.duration_minutes)],
          ["Parking Fee", format_money(receipt.parking_fee_cents)],
          ["Lost Ticket Fee", format_money(receipt.lost_ticket_fee_cents)],
          ["Payment Method", format_text(receipt.method)],
          ["Amount Received", format_money(receipt.amount_tendered_cents)],
          ["Change", format_money(receipt.change_cents)],
          ["Received By", receipt.received_by_name],
        ]}
      />
    </div>
  );
}
