"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { CheckboxField } from "@/components/common/checkbox_field";
import { DataBoundary } from "@/components/common/data_boundary";
import { IconButton } from "@/components/common/icon_button";
import { Modal } from "@/components/common/modal";
import { ResponsiveLabel } from "@/components/common/responsive_label";
import { PageHead } from "@/components/common/page_head";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { use_vehicle_types } from "@/shared/hooks/use_vehicle_types";
import { apply_api_error } from "@/shared/utils/error_utils";
import { cents_to_input, format_money, money_to_cents } from "@/shared/utils/formatters";
import type { VehicleType } from "@/types/api";

interface Draft { code: string; name: string; description: string; base_minutes: string; base: string; extra: string; daily: string; grace: string; lost: string; is_active: boolean }

const EMPTY: Draft = { code: "", name: "", description: "", base_minutes: "60", base: "", extra: "", daily: "", grace: "15", lost: "", is_active: true };

function to_draft(t: VehicleType): Draft {
  return { code: t.code, name: t.name, description: t.description ?? "", base_minutes: String(t.base_minutes), base: cents_to_input(t.base_fee_cents), extra: cents_to_input(t.extra_hour_fee_cents), daily: cents_to_input(t.daily_max_cents), grace: String(t.grace_minutes), lost: cents_to_input(t.lost_ticket_fee_cents), is_active: t.is_active === 1 };
}

function RateForm({ editing, on_close, on_saved }: { editing: VehicleType | null; on_close: () => void; on_saved: () => void }) {
  const toast = use_toast();
  const [draft, set_draft] = useState<Draft>(editing ? to_draft(editing) : EMPTY);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const set = (key: keyof Draft) => (value: string) => set_draft((d) => ({ ...d, [key]: value }));
  const save = async () => {
    if (busy) return;
    const next: Record<string, string> = {};
    if (!editing && !draft.code.trim()) next.code = "Enter A Code";
    if (!draft.name.trim()) next.name = "Enter The Name";
    for (const [key, field] of [["base", "base_fee_cents"], ["extra", "extra_hour_fee_cents"], ["daily", "daily_max_cents"], ["lost", "lost_ticket_fee_cents"]] as const) {
      if (!Number.isFinite(money_to_cents(draft[key])) || draft[key] === "") next[field] = "Enter An Amount";
    }
    set_errors(next);
    if (Object.keys(next).length) return;
    const body = {
      ...(editing ? {} : { code: draft.code }),
      name: draft.name, description: draft.description, base_minutes: Number(draft.base_minutes), grace_minutes: Number(draft.grace),
      base_fee_cents: money_to_cents(draft.base), extra_hour_fee_cents: money_to_cents(draft.extra), daily_max_cents: money_to_cents(draft.daily),
      lost_ticket_fee_cents: money_to_cents(draft.lost), is_active: draft.is_active,
    };
    set_busy(true);
    try {
      await api_data(editing ? `/vehicle_types/${editing.id}` : "/vehicle_types", { method: editing ? "PATCH" : "POST", body });
      toast.show("success", "Rate Saved");
      on_saved();
      on_close();
    } catch (error) {
      apply_api_error(error, set_errors, (m) => toast.show("error", m));
    } finally {
      set_busy(false);
    }
  };
  return (
    <Modal open title={editing ? `Edit ${editing.name}` : "Add Vehicle Type"} onClose={on_close} footer={<><Button onClick={on_close}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Save Rate</Button></>}>
      <div className="form_row">
        {!editing && <TextField label="Code" value={draft.code} onChange={(v) => set("code")(v.toLowerCase())} error={errors.code} maxLength={20} />}
        <TextField label="Name" value={draft.name} onChange={set("name")} error={errors.name} maxLength={40} />
      </div>
      <TextField label="Description" value={draft.description} onChange={set("description")} error={errors.description} maxLength={160} />
      <div className="form_row">
        <TextField label="Base Minutes" type="number" value={draft.base_minutes} onChange={set("base_minutes")} error={errors.base_minutes} />
        <TextField label="Grace Minutes" type="number" value={draft.grace} onChange={set("grace")} error={errors.grace_minutes} />
      </div>
      <div className="form_row">
        <TextField label="Base Fee (PHP)" type="number" step="0.01" value={draft.base} onChange={set("base")} error={errors.base_fee_cents} />
        <TextField label="Extra Hour Fee (PHP)" type="number" step="0.01" value={draft.extra} onChange={set("extra")} error={errors.extra_hour_fee_cents} />
      </div>
      <div className="form_row">
        <TextField label="Daily Maximum (PHP)" type="number" step="0.01" value={draft.daily} onChange={set("daily")} error={errors.daily_max_cents} />
        <TextField label="Lost Ticket Fee (PHP)" type="number" step="0.01" value={draft.lost} onChange={set("lost")} error={errors.lost_ticket_fee_cents} />
      </div>
      <CheckboxField label="Active" checked={draft.is_active} onChange={(checked) => set_draft((d) => ({ ...d, is_active: checked }))} />
    </Modal>
  );
}

function Rates() {
  const types = use_vehicle_types();
  const [editing, set_editing] = useState<VehicleType | null>(null);
  const [adding, set_adding] = useState(false);
  return (
    <>
      <PageHead title="Rates" subtitle="Fees for each vehicle type." actions={<Button variant="primary" icon="plus" onClick={() => set_adding(true)}><ResponsiveLabel long="Add Vehicle Type" short="Add Type" /></Button>} />
      <DataBoundary status={types.status} error={types.error} onRetry={types.reload} is_empty={!types.data?.length} empty_title="No Vehicle Types" empty_body="Add a vehicle type to set its rates.">
        <TableWrapper label="Rates">
          <table className="data_table">
            <thead><tr><th data-align="left">Type</th><th>Base Time</th><th>Base Fee</th><th>Extra Hour</th><th>Daily Max</th><th>Grace</th><th>Lost Ticket</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {types.data?.map((t) => (
                <tr key={t.id}>
                  <td data-align="left" title={t.description ?? t.name}>{t.name}</td>
                  <td>{t.base_minutes} Min</td>
                  <td>{format_money(t.base_fee_cents)}</td>
                  <td>{format_money(t.extra_hour_fee_cents)}</td>
                  <td>{format_money(t.daily_max_cents)}</td>
                  <td>{t.grace_minutes} Min</td>
                  <td>{format_money(t.lost_ticket_fee_cents)}</td>
                  <td><StatusTag status={t.is_active ? "available" : "inactive"} /></td>
                  <td><IconButton icon="edit" label={`Edit ${t.name}`} onClick={() => set_editing(t)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      </DataBoundary>
      {(adding || editing) && <RateForm editing={editing} on_close={() => { set_adding(false); set_editing(null); }} on_saved={types.reload} />}
    </>
  );
}

export default function RatesPage() {
  return <RoleGuard roles={["admin", "manager"]}><Rates /></RoleGuard>;
}
