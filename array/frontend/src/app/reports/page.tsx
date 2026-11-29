"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { StatCard } from "@/components/common/stat_card";
import { TableWrapper } from "@/components/common/table_wrapper";
import { DateField } from "@/components/common/date_field";
import { Row } from "@/components/common/row";
import { api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { format_money, format_number, next_day_iso, start_of_day_iso } from "@/shared/utils/formatters";
import type { IncomeReport, IncomeRow } from "@/types/api";

function BreakdownTable({ label, name_header, rows }: { label: string; name_header: string; rows: (IncomeRow & { name: string })[] }) {
  return (
    <section className="card card_fill">
      <SectionHead title={label} />
      <TableWrapper label={label}>
        <table className="data_table" style={{ minWidth: "24rem" }}>
          <thead><tr><th data-align="left">{name_header}</th><th>Payments</th><th>Income</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}><td data-align="left" title={r.name}>{r.name}</td><td>{format_number(r.payments)}</td><td>{format_money(r.total_cents)}</td></tr>
            ))}
          </tbody>
        </table>
      </TableWrapper>
    </section>
  );
}

function Reports() {
  const today = new Date().toLocaleDateString("en-CA");
  const [from, set_from] = useState(today);
  const [to, set_to] = useState(today);
  const invalid = Boolean(from && to && from > to);
  const report = use_async_data(
    (signal) => (invalid ? Promise.resolve(null) : api_data<IncomeReport>("/reports/income" + query_string({ from: from ? start_of_day_iso(from) : "", to: to ? next_day_iso(to) : "" }), { signal })),
    [from, to, invalid],
  );
  const data = report.data;
  return (
    <>
      <PageHead title="Reports" subtitle="Income per floor, vehicle type and payment method." />
      <div className="card">
        <div className="form_row">
          <DateField label="From" value={from} onChange={set_from} />
          <DateField label="To" value={to} onChange={set_to} error={invalid ? "End Date Must Be After The Start Date" : undefined} />
        </div>
      </div>
      <DataBoundary status={report.status} error={report.error} onRetry={report.reload} is_empty={!data} empty_title="Pick A Valid Date Range">
        {data && (
          <>
            <Row justify="around" wrap fill className="stat_grid">
              <StatCard label="Total Income" value={format_money(data.total_cents)} tone="success" />
              <StatCard label="Payments" value={format_number(data.payments)} />
              <StatCard label="Lost Ticket Fees" value={format_money(data.lost_fees_cents)} tone="warning" />
            </Row>
            <Row justify="center" wrap fill className="card_grid">
              <BreakdownTable label="Income Per Floor" name_header="Floor" rows={data.by_level.map((r) => ({ ...r, name: r.level_name }))} />
              <BreakdownTable label="Income Per Vehicle Type" name_header="Vehicle Type" rows={data.by_vehicle_type.map((r) => ({ ...r, name: r.vehicle_type_name }))} />
              <BreakdownTable label="Income Per Method" name_header="Method" rows={data.by_method.map((r) => ({ ...r, name: format_text(r.method) }))} />
              <BreakdownTable label="Income Per Attendant" name_header="Attendant" rows={data.by_attendant.map((r) => ({ ...r, name: r.full_name }))} />
            </Row>
          </>
        )}
      </DataBoundary>
    </>
  );
}

export default function ReportsPage() {
  return <RoleGuard roles={["admin", "manager"]}><Reports /></RoleGuard>;
}
