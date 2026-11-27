"use client";
import { useEffect, useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Modal } from "@/components/common/modal";
import { PageHead } from "@/components/common/page_head";
import { ReceiptView } from "@/components/common/receipt_view";
import { SectionHead } from "@/components/common/section_head";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text_field";
import { TicketSlip } from "@/components/common/ticket_slip";
import { use_toast } from "@/components/common/toast";
import { api_data, query_string } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_duration, format_money, money_to_cents } from "@/shared/utils/formatters";
import type { PaymentMethod, Quote, Receipt, Ticket } from "@/types/api";

const METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "ewallet", label: "E-Wallet" },
];

function ExitForm() {
  const toast = use_toast();
  const [query, set_query] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [searching, set_searching] = useState(false);
  const [ticket, set_ticket] = useState<Ticket | null>(null);
  const [quote, set_quote] = useState<Quote | null>(null);
  const [quoting, set_quoting] = useState(false);
  const [is_lost, set_is_lost] = useState(false);
  const [method, set_method] = useState<PaymentMethod>("cash");
  const [tendered, set_tendered] = useState("");
  const [paying, set_paying] = useState(false);
  const [receipt, set_receipt] = useState<Receipt | null>(null);

  useEffect(() => {
    if (!ticket) return;
    const controller = new AbortController();
    set_quoting(true);
    api_data<Quote>(`/tickets/${ticket.id}/quote${query_string({ lost: is_lost ? "true" : "" })}`, { signal: controller.signal })
      .then(set_quote)
      .catch((error) => { if (!controller.signal.aborted) apply_api_error(error, set_errors, (m) => toast.show("error", m)); })
      .finally(() => { if (!controller.signal.aborted) set_quoting(false); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket, is_lost]);

  const reset = () => { set_ticket(null); set_quote(null); set_is_lost(false); set_tendered(""); set_method("cash"); set_query(""); };

  const search = async (event: React.FormEvent) => {
    event.preventDefault();
    if (searching) return;
    if (query.trim().length < 2) { set_errors({ q: "Enter A Ticket Number Or Plate" }); return; }
    set_errors({});
    set_searching(true);
    try {
      set_ticket(await api_data<Ticket>(`/tickets/lookup${query_string({ q: query.trim() })}`));
      set_is_lost(false);
      set_tendered("");
    } catch (error) {
      set_ticket(null); set_quote(null);
      apply_api_error(error, set_errors, (m) => set_errors({ q: m }));
    } finally {
      set_searching(false);
    }
  };

  const pay = async () => {
    if (!ticket || !quote || paying) return;
    const cents = method === "cash" ? money_to_cents(tendered || "0") : quote.amount_cents;
    if (method === "cash" && (!Number.isFinite(cents) || cents < quote.amount_cents)) {
      set_errors({ amount_tendered_cents: "Enter An Amount Equal Or Higher Than The Total" });
      return;
    }
    set_errors({});
    set_paying(true);
    try {
      set_receipt(await api_data<Receipt>("/payments", { method: "POST", body: { ticket_id: ticket.id, method, is_lost, amount_tendered_cents: cents } }));
      reset();
    } catch (error) {
      apply_api_error(error, set_errors, (m) => toast.show("error", m));
    } finally {
      set_paying(false);
    }
  };

  const change = quote && method === "cash" && tendered ? Math.max(0, money_to_cents(tendered) - quote.amount_cents) : 0;

  return (
    <>
      <PageHead title="Exit" subtitle="Find the ticket, collect payment and release the slot." />
      <form className="card" onSubmit={search} noValidate>
        <div className="form_row">
          <TextField label="Ticket Number Or Plate" value={query} onChange={(v) => set_query(v.toUpperCase())} error={errors.q} autoComplete="off" autoCapitalize="characters" />
          <div style={{ flex: "0 0 auto" }}><Button type="submit" variant="primary" icon="search" loading={searching}>Find Ticket</Button></div>
        </div>
      </form>
      {ticket && (
        <div className="card_grid">
          <section className="card"><SectionHead title="Ticket" /><TicketSlip ticket={ticket} /></section>
          <section className="card">
            <SectionHead title="Payment" />
            {quoting && !quote ? <Skeleton lines={3} /> : quote && (
              <>
                <div className="receipt">
                  <div className="receipt_row"><span className="muted">Duration</span><span>{format_duration(quote.duration_minutes)}</span></div>
                  <div className="receipt_row"><span className="muted">Parking Fee</span><span>{format_money(quote.parking_fee_cents)}</span></div>
                  {is_lost && <div className="receipt_row"><span className="muted">Lost Ticket Fee</span><span>{format_money(quote.lost_ticket_fee_cents)}</span></div>}
                  <div className="total_line"><span>Total Due</span><span>{format_money(quote.amount_cents)}</span></div>
                </div>
                <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", minHeight: "var(--touch_target)" }}>
                  <input type="checkbox" checked={is_lost} onChange={(e) => set_is_lost(e.target.checked)} /> Customer Lost The Ticket
                </label>
                {is_lost && <Banner kind="warning">Confirm the driver and plate number before adding the lost ticket fee.</Banner>}
                <div className="form_row">
                  <SelectField label="Payment Method" value={method} onChange={(v) => set_method((v || "cash") as PaymentMethod)} options={METHODS} />
                  {method === "cash" && <TextField label="Amount Received" type="number" inputMode="decimal" min={0} step="0.01" value={tendered} onChange={set_tendered} error={errors.amount_tendered_cents} />}
                </div>
                {method === "cash" && <div className="receipt_row"><span className="muted">Change</span><strong>{format_money(change)}</strong></div>}
                <div className="form_actions">
                  <Button onClick={reset}>Cancel</Button>
                  <Button variant="primary" icon="check" loading={paying || quoting} onClick={pay}>Confirm Payment</Button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
      <Modal open={receipt !== null} title="Payment Received" onClose={() => set_receipt(null)} footer={<><Button icon="printer" onClick={() => window.print()} grow>Print</Button><Button variant="primary" onClick={() => set_receipt(null)} grow>Done</Button></>}>
        {receipt && <ReceiptView receipt={receipt} />}
      </Modal>
    </>
  );
}

export default function ExitPage() {
  return <RoleGuard><ExitForm /></RoleGuard>;
}
