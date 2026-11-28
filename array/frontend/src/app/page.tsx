"use client";
import { useMemo, useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { DataBoundary } from "@/components/common/data_boundary";
import { Row } from "@/components/common/row";
import { PageHead } from "@/components/common/page_head";
import { StatCard } from "@/components/common/stat_card";
import { StatusTag } from "@/components/common/status_tag";
import { BlockedSlotDialog } from "@/components/parking/blocked_slot_dialog";
import { SlotBoard } from "@/components/parking/slot_board";
import { SlotEntranceDialog } from "@/components/parking/slot_entrance_dialog";
import { SlotExitDialog } from "@/components/parking/slot_exit_dialog";
import { api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_money, format_number, start_of_day_iso } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { Board, BoardArea, BoardLevel, BoardSlot, IncomeReport } from "@/types/api";

interface Pick { slot: BoardSlot; area: BoardArea; level: BoardLevel }

function Dashboard() {
  const { user } = use_auth();
  const is_manager = user?.role !== "attendant";
  const board = use_async_data((signal) => api_data<Board>("/parking/board", { signal }), []);
  const income = use_async_data(
    (signal) => (is_manager ? api_data<IncomeReport>("/reports/income" + query_string({ from: start_of_day_iso(new Date().toLocaleDateString("en-CA")) }), { signal }) : Promise.resolve(null)),
    [is_manager],
  );
  const [pick, set_pick] = useState<Pick | null>(null);

  const totals = useMemo(() => {
    const result = { total: 0, available: 0, occupied: 0, inaccessible: 0 };
    board.data?.levels.forEach((l) => l.areas.forEach((a) => a.slots.forEach((s) => { result.total += 1; result[s.status] += 1; })));
    return result;
  }, [board.data]);

  const refresh = () => { board.reload(); income.reload(); };
  const close = () => set_pick(null);

  return (
    <>
      <PageHead title="Dashboard" subtitle="Tap a free slot to issue a ticket. Tap an occupied slot to take payment." actions={<Button icon="refresh" onClick={refresh}>Refresh</Button>} />
      <DataBoundary status={board.status} error={board.error} onRetry={board.reload} is_empty={!board.data?.levels.length} empty_title="No Levels Yet" empty_body="Ask a manager to add levels, areas and slots." skeleton_lines={5}>
        <Row justify="around" wrap fill className="stat_grid">
          <StatCard label="Total Slots" value={format_number(totals.total)} />
          <StatCard label="Available" value={format_number(totals.available)} tone="success" />
          <StatCard label="Occupied" value={format_number(totals.occupied)} tone="info" />
          <StatCard label="Not Accessible" value={format_number(totals.inaccessible)} tone="warning" />
          {is_manager && <StatCard label="Income Today" value={format_money(income.data?.total_cents)} tone="success" />}
        </Row>
        <Row justify="center" wrap aria-label="Slot Status Legend">
          <StatusTag status="available" />
          <StatusTag status="occupied" />
          <StatusTag status="inaccessible" />
        </Row>
        <SlotBoard levels={board.data?.levels ?? []} onPick={(slot, area, level) => set_pick({ slot, area, level })} />
      </DataBoundary>
      {pick?.slot.status === "available" && <SlotEntranceDialog {...pick} onClose={close} onChanged={refresh} />}
      {pick?.slot.status === "occupied" && <SlotExitDialog slot={pick.slot} onClose={close} onChanged={refresh} />}
      {pick?.slot.status === "inaccessible" && <BlockedSlotDialog {...pick} onClose={close} onChanged={refresh} />}
    </>
  );
}

export default function HomePage() {
  return <RoleGuard><Dashboard /></RoleGuard>;
}
