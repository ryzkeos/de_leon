"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { DataBoundary } from "@/components/common/data_boundary";
import { Modal } from "@/components/common/modal";
import { ResponsiveLabel } from "@/components/common/responsive_label";
import { Row } from "@/components/common/row";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { SelectField } from "@/components/common/select_field";
import { StatusTag } from "@/components/common/status_tag";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { use_vehicle_types } from "@/shared/hooks/use_vehicle_types";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_datetime, format_number } from "@/shared/utils/formatters";
import type { AreaSummary, LevelSummary, Overview, SlotRecord } from "@/types/api";

type Dialog = { kind: "level" } | { kind: "area"; level: LevelSummary } | { kind: "slots"; area: AreaSummary } | { kind: "view"; area: AreaSummary; level: LevelSummary } | null;

function useSubmit(on_done: () => void) {
  const toast = use_toast();
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const submit = async (work: () => Promise<unknown>, success: string) => {
    if (busy) return;
    set_busy(true);
    try {
      await work();
      toast.show("success", success);
      set_errors({});
      on_done();
    } catch (error) {
      apply_api_error(error, set_errors, (m) => toast.show("error", m));
    } finally {
      set_busy(false);
    }
  };
  return { errors, set_errors, busy, submit };
}

function LevelForm({ overview, on_close, on_saved }: { overview: Overview; on_close: () => void; on_saved: () => void }) {
  const next_number = Math.max(0, ...overview.levels.map((l) => l.level_number)) + 1;
  const [name, set_name] = useState("");
  const [number, set_number] = useState(String(next_number));
  const { errors, busy, submit, set_errors } = useSubmit(() => { on_saved(); on_close(); });
  const save = () => {
    if (!name.trim()) return set_errors({ name: "Enter The Level Name" });
    submit(() => api_data("/parking/levels", { method: "POST", body: { name, level_number: Number(number) } }), "Level Added");
  };
  return (
    <Modal open title="Add Level" onClose={on_close} footer={<><Button onClick={on_close}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Save Level</Button></>}>
      <TextField label="Level Name" value={name} onChange={set_name} error={errors.name} maxLength={40} />
      <TextField label="Level Number" type="number" value={number} onChange={set_number} error={errors.level_number} />
    </Modal>
  );
}

function AreaForm({ level, on_close, on_saved }: { level: LevelSummary; on_close: () => void; on_saved: () => void }) {
  const types = use_vehicle_types();
  const [name, set_name] = useState("");
  const [type_id, set_type_id] = useState("");
  const { errors, busy, submit, set_errors } = useSubmit(() => { on_saved(); on_close(); });
  const save = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Enter The Area Name";
    if (!type_id) next.vehicle_type_id = "Choose A Vehicle Type";
    if (Object.keys(next).length) return set_errors(next);
    submit(() => api_data("/parking/areas", { method: "POST", body: { level_id: level.id, vehicle_type_id: Number(type_id), name } }), "Area Added");
  };
  const options = (types.data ?? []).filter((t) => t.is_active).map((t) => ({ value: String(t.id), label: t.name }));
  return (
    <Modal open title={`Add Area To ${level.name}`} onClose={on_close} footer={<><Button onClick={on_close}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Save Area</Button></>}>
      <TextField label="Area Name" value={name} onChange={set_name} error={errors.name} maxLength={40} />
      <SelectField label="Vehicle Type" value={type_id} onChange={set_type_id} options={options} error={errors.vehicle_type_id} />
    </Modal>
  );
}

function SlotsForm({ area, on_close, on_saved }: { area: AreaSummary; on_close: () => void; on_saved: () => void }) {
  const [prefix, set_prefix] = useState("");
  const [count, set_count] = useState("");
  const { errors, busy, submit, set_errors } = useSubmit(() => { on_saved(); on_close(); });
  const save = () => {
    const next: Record<string, string> = {};
    if (!prefix.trim()) next.prefix = "Enter A Prefix";
    if (!Number(count)) next.count = "Enter How Many Slots";
    if (Object.keys(next).length) return set_errors(next);
    submit(() => api_data(`/parking/areas/${area.id}/slots`, { method: "POST", body: { prefix, count: Number(count) } }), "Slots Added");
  };
  return (
    <Modal open title={`Add Slots To ${area.name}`} onClose={on_close} footer={<><Button onClick={on_close}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>Add Slots</Button></>}>
      <TextField label="Slot Prefix" value={prefix} onChange={(v) => set_prefix(v.toUpperCase())} error={errors.prefix} maxLength={8} />
      <TextField label="How Many Slots" type="number" value={count} onChange={set_count} error={errors.count} min={1} max={200} />
    </Modal>
  );
}

function SlotStatusForm({ slot, on_close, on_saved }: { slot: SlotRecord; on_close: () => void; on_saved: () => void }) {
  const to_block = slot.status === "available";
  const [reason, set_reason] = useState("");
  const { errors, busy, submit, set_errors } = useSubmit(() => { on_saved(); on_close(); });
  const save = () => {
    if (to_block && !reason.trim()) return set_errors({ reason: "Enter A Reason" });
    submit(() => api_data(`/parking/slots/${slot.id}/status`, { method: "PATCH", body: { status: to_block ? "inaccessible" : "available", reason } }), "Slot Updated");
  };
  return (
    <Modal open title={`Slot ${slot.code}`} onClose={on_close} footer={<><Button onClick={on_close}>Cancel</Button><Button variant="primary" loading={busy} onClick={save}>{to_block ? <ResponsiveLabel long="Mark Not Accessible" short="Block" /> : <ResponsiveLabel long="Mark Available" short="Release" />}</Button></>}>
      {slot.status === "occupied" ? (
        <p>Occupied by {slot.plate_number} since {format_datetime(slot.entry_at)}. It frees after payment.</p>
      ) : to_block ? (
        <TextField label="Reason" value={reason} onChange={set_reason} error={errors.reason} maxLength={160} />
      ) : (
        <p>This slot is not accessible{slot.inaccessible_reason ? `: ${slot.inaccessible_reason}` : ""}. Mark it available again?</p>
      )}
    </Modal>
  );
}

function AreaSlots({ area, on_changed }: { area: AreaSummary; on_changed: () => void }) {
  const slots = use_async_data((signal) => api_data<SlotRecord[]>(`/parking/areas/${area.id}/slots`, { signal }), [area.id, area.available, area.inaccessible]);
  const [slot, set_slot] = useState<SlotRecord | null>(null);
  return (
    <DataBoundary status={slots.status} error={slots.error} onRetry={slots.reload} is_empty={!slots.data?.length} empty_title="No Slots Yet" empty_body="Add slots to this area.">
      <ul className="plain_list slot_grid">
        {slots.data?.map((s) => (
          <li key={s.id}>
            <button type="button" className="slot_cell" style={{ width: "100%" }} onClick={() => set_slot(s)} aria-label={`Slot ${s.code}, ${s.status}`}>
              <strong>{s.code}</strong>
              <StatusTag status={s.status} />
            </button>
          </li>
        ))}
      </ul>
      {slot && <SlotStatusForm slot={slot} on_close={() => set_slot(null)} on_saved={() => { slots.reload(); on_changed(); }} />}
    </DataBoundary>
  );
}

function ParkingManager() {
  const overview = use_async_data((signal) => api_data<Overview>("/parking/overview", { signal }), []);
  const [dialog, set_dialog] = useState<Dialog>(null);
  const toast = use_toast();
  const close = () => set_dialog(null);
  const toggle_level = async (level: LevelSummary) => {
    try {
      await api_data(`/parking/levels/${level.id}`, { method: "PATCH", body: { is_active: !level.is_active } });
      toast.show("success", level.is_active ? "Level Closed" : "Level Opened");
      overview.reload();
    } catch (error) {
      apply_api_error(error, () => undefined, (m) => toast.show("error", m));
    }
  };
  return (
    <>
      <PageHead title="Parking" subtitle="Levels, areas and slots." actions={<Button variant="primary" icon="plus" onClick={() => set_dialog({ kind: "level" })}>Add Level</Button>} />
      <DataBoundary status={overview.status} error={overview.error} onRetry={overview.reload} is_empty={!overview.data?.levels.length} empty_title="No Levels Yet" empty_body="Add a level, then areas for each vehicle type." empty_action={<Button variant="primary" icon="plus" onClick={() => set_dialog({ kind: "level" })}>Add Level</Button>}>
        {overview.data?.levels.map((level) => (
          <section key={level.id} className="card" aria-label={level.name}>
            <SectionHead title={level.name} note={<>{format_number(level.available)} Free Of {format_number(level.total)} {level.is_active ? "" : "(Closed)"}</>} />
            <Row justify="between" fill>
              <Button icon="plus" onClick={() => set_dialog({ kind: "area", level })}>Add Area</Button>
              <Button onClick={() => toggle_level(level)}>{level.is_active ? "Close Level" : "Open Level"}</Button>
            </Row>
            <ul className="plain_list">
              {level.areas.map((area) => (
                <li key={area.id} className="area_row">
                  <span title={`${area.name} (${area.vehicle_type_name})`}>{area.name}</span>
                  <Row justify="between" fill>
                    <Button onClick={() => set_dialog({ kind: "view", area, level })}>Slots</Button>
                    <Button icon="plus" onClick={() => set_dialog({ kind: "slots", area })}>Add</Button>
                  </Row>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </DataBoundary>
      {dialog?.kind === "level" && overview.data && <LevelForm overview={overview.data} on_close={close} on_saved={overview.reload} />}
      {dialog?.kind === "area" && <AreaForm level={dialog.level} on_close={close} on_saved={overview.reload} />}
      {dialog?.kind === "slots" && <SlotsForm area={dialog.area} on_close={close} on_saved={overview.reload} />}
      {dialog?.kind === "view" && (
        <Modal open title={`${dialog.area.name} (${dialog.area.vehicle_type_name}) Slots`} onClose={close}>
          <AreaSlots area={dialog.area} on_changed={overview.reload} />
        </Modal>
      )}
    </>
  );
}

export default function ParkingPage() {
  return <RoleGuard roles={["admin", "manager"]}><ParkingManager /></RoleGuard>;
}
