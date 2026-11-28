"use client";
import { useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { CheckboxField } from "@/components/common/checkbox_field";
import { ErrorState } from "@/components/common/error_state";
import { ResponsiveLabel } from "@/components/common/responsive_label";
import { Modal } from "@/components/common/modal";
import { ReceiptView } from "@/components/common/receipt_view";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text_field";
import { TicketSlip } from "@/components/common/ticket_slip";
import { use_toast } from "@/components/common/toast";
import { api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_duration, format_money, money_to_cents } from "@/shared/utils/formatters";
import type { BoardSlot, PaymentMethod, Quote, Receipt, Ticket } from "@/types/api";

const METHODS = [{ value: "cash", label: "Cash" }, { value: "card", label: "Card" }, { value: "ewallet", label: "E-Wallet" }];

interface Props { slot: BoardSlot; onClose: () => void; onChanged: () => void }

export function SlotExitDialog({ slot, onClose, onChanged }: Props) {
  const toast = use_toast();
  const [is_lost, set_is_lost] = useState(false);
  const [method, set_method] = useState<PaymentMethod>("cash");
  const [tendered, set_tendered] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [paying, set_paying] = useState(false);
  const [receipt, set_receipt] = useState<Receipt | null>(null);
  const ticket = use_async_data((signal) => api_data<Ticket>(`/tickets/${slot.ticket_id}`, { signal }), [slot.ticket_id]);
  const quote = use_async_data((signal) => api_data<Quote>(`/tickets/${slot.ticket_id}/quote${query_string({ lost: is_lost ? "true" : "" })}`, { signal }), [slot.ticket_id, is_lost]);

  if (receipt) {
    return (
      <Modal open title="Payment Received" onClose={onClose} footer={<><Button icon="printer" onClick={() => window.print()}>Print</Button><Button variant="primary" onClick={onClose}>Done</Button></>}>
        <ReceiptView receipt={receipt} />
      </Modal>
    );
  }

  const amount = quote.data?.amount_cents ?? 0;
  const change = method === "cash" && tendered ? Math.max(0, money_to_cents(tendered) - amount) : 0;

  const pay = async () => {
    if (!quote.data || paying) return;
    const cents = method === "cash" ? money_to_cents(tendered || "0") : quote.data.amount_cents;
    if (method === "cash" && (!Number.isFinite(cents) || cents < quote.data.amount_cents)) {
      set_errors({ amount_tendered_cents: "Enter An Amount Equal Or Higher Than The Total" });
      return;
    }
    set_errors({});
    set_paying(true);
    try {
      set_receipt(await api_data<Receipt>("/payments", { method: "POST", body: { ticket_id: slot.ticket_id, method, is_lost, amount_tendered_cents: cents } }));
      onChanged();
    } catch (error) {
      apply_api_error(error, set_errors, (message) => toast.show("error", message));
    } finally {
      set_paying(false);
    }
  };

  const failed = ticket.status === "error" ? ticket.error : quote.status === "error" ? quote.error : "";
  return (
    <Modal open title={`Exit, Slot ${slot.code}`} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" loading={paying} disabled={!quote.data || Boolean(failed)} onClick={pay}><ResponsiveLabel long="Confirm Payment" short="Pay" /></Button></>}>
      {failed ? (
        <ErrorState message={failed} onRetry={() => { ticket.reload(); quote.reload(); }} />
      ) : !ticket.data || !quote.data ? (
        <Skeleton lines={5} />
      ) : (
        <div className="stack">
          <TicketSlip ticket={ticket.data} />
          <div className="receipt">
            <div className="receipt_row"><span className="muted">Duration</span><span>{format_duration(quote.data.duration_minutes)}</span></div>
            <div className="receipt_row"><span className="muted">Parking Fee</span><span>{format_money(quote.data.parking_fee_cents)}</span></div>
            {is_lost && <div className="receipt_row"><span className="muted">Lost Ticket Fee</span><span>{format_money(quote.data.lost_ticket_fee_cents)}</span></div>}
            <div className="total_line"><span>Total Due</span><span>{format_money(quote.data.amount_cents)}</span></div>
          </div>
          <CheckboxField label="Customer Lost The Ticket" checked={is_lost} onChange={set_is_lost} />
          {is_lost && <Banner kind="warning">Confirm the driver and plate number before adding the lost ticket fee.</Banner>}
          <div className="form_row">
            <SelectField label="Payment Method" value={method} onChange={(v) => set_method((v || "cash") as PaymentMethod)} options={METHODS} />
            {method === "cash" && <TextField label="Amount Received" type="number" inputMode="decimal" min={0} step="0.01" value={tendered} onChange={set_tendered} error={errors.amount_tendered_cents} />}
          </div>
          {method === "cash" && <div className="receipt_row"><span className="muted">Change</span><strong>{format_money(change)}</strong></div>}
        </div>
      )}
    </Modal>
  );
}
