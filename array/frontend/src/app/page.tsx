"use client";
import { RoleGuard } from "@/components/auth/role_guard";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { ResponsiveLabel } from "@/components/common/responsive_label";
import { SectionHead } from "@/components/common/section_head";
import { StatCard } from "@/components/common/stat_card";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { api, api_data, query_string } from "@/services/api_service";
import { format_money, format_number, start_of_day_iso } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { IncomeReport, LevelSummary, Overview, Paged, Ticket } from "@/types/api";

function Meter({ level }: { level: { total: number; occupied: number; inaccessible: number } }) {
  const total = Math.max(level.total, 1);
  return (
    <div className="meter" role="img" aria-label={`${level.occupied} occupied, ${level.inaccessible} not accessible, of ${level.total} slots`}>
      <span className="meter_part meter_occupied" style={{ width: `${(level.occupied / total) * 100}%` }} />
      <span className="meter_part meter_inaccessible" style={{ width: `${(level.inaccessible / total) * 100}%` }} />
    </div>
  );
}

function LevelCard({ level }: { level: LevelSummary }) {
  return (
    <section className="card" aria-label={level.name}>
      <SectionHead title={level.name} note={level.is_active ? `${format_number(level.available)} Available` : "Closed"} />
      <Meter level={level} />
      <ul className="plain_list">
        {level.areas.map((area) => (
          <li key={area.id} className="area_row">
            <span title={`${area.name} (${area.vehicle_type_name})`}>{area.name}</span>
            <span className="muted" title={`${area.available} free, ${area.occupied} used, ${area.inaccessible} not accessible`}><ResponsiveLabel long={`${format_number(area.available)} Free, ${format_number(area.occupied)} Used, ${format_number(area.inaccessible)} Blocked`} short={`${format_number(area.available)} Free`} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Dashboard() {
  const { user } = use_auth();
  const is_manager = user?.role !== "attendant";
  const overview = use_async_data((signal) => api_data<Overview>("/parking/overview", { signal }), []);
  const active = use_async_data(async (signal) => (await api<Paged<Ticket>>("/tickets" + query_string({ status: "active", page_size: 1 }), { signal })).meta.total, []);
  const income = use_async_data(
    (signal) => (is_manager ? api_data<IncomeReport>("/reports/income" + query_string({ from: start_of_day_iso(new Date().toLocaleDateString("en-CA")) }), { signal }) : Promise.resolve(null)),
    [is_manager],
  );
  const totals = overview.data?.totals;
  return (
    <>
      <PageHead title="Dashboard" subtitle="Live view of every level and area." />
      <DataBoundary status={overview.status} error={overview.error} onRetry={overview.reload} is_empty={!overview.data?.levels.length} empty_title="No Levels Yet" empty_body="Ask a manager to add levels and areas." skeleton_lines={4}>
        <div className="stat_grid">
          <StatCard label="Total Slots" value={format_number(totals?.total)} />
          <StatCard label="Available" value={format_number(totals?.available)} tone="success" />
          <StatCard label="Occupied" value={format_number(totals?.occupied)} tone="info" />
          <StatCard label="Not Accessible" value={format_number(totals?.inaccessible)} tone="warning" />
          <StatCard label="Active Tickets" value={format_number(active.data)} />
          {is_manager && <StatCard label="Income Today" value={format_money(income.data?.total_cents)} tone="success" />}
        </div>
        <div className="card_grid">
          {overview.data?.levels.map((level) => <LevelCard key={level.id} level={level} />)}
        </div>
      </DataBoundary>
    </>
  );
}

export default function HomePage() {
  return <RoleGuard><Dashboard /></RoleGuard>;
}
