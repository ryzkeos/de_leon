"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { DataBoundary } from "@/components/common/data_boundary";
import { Modal } from "@/components/common/modal";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { Pagination } from "@/components/common/pagination";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { FilterSelect } from "@/components/common/filter_select";
import { TicketSlip } from "@/components/common/ticket_slip";
import { api, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_datetime, format_value } from "@/shared/utils/formatters";
import type { Paged, Ticket } from "@/types/api";

const FILTERS = [{ value: "", label: "All" }, { value: "active", label: "Active" }, { value: "paid", label: "Paid" }];
const PAGE_SIZE = 15;

function TicketList() {
  const [status, set_status] = useState("");
  const [search, set_search] = useState("");
  const [q, set_q] = useState("");
  const [page, set_page] = useState(1);
  const [selected, set_selected] = useState<Ticket | null>(null);
  const list = use_async_data((signal) => api<Paged<Ticket>>("/tickets" + query_string({ status, q, page, page_size: PAGE_SIZE }), { signal }), [status, q, page]);
  const rows = list.data?.data ?? [];
  return (
    <>
      <PageHead title="Tickets" subtitle="All tickets issued at the entrance." />
      <form className="card toolbar" role="search" onSubmit={(event) => { event.preventDefault(); set_q(search.trim()); set_page(1); }}>
        <TextField compact label="Search" type="search" value={search} onChange={set_search} autoComplete="off" />
        <IconButton icon="search" label="Search" type="submit" className="icon_button_primary" />
        <FilterSelect label="Filter Tickets" value={status} onChange={(value) => { set_status(value); set_page(1); }} options={FILTERS} />
      </form>
      <DataBoundary status={list.status} error={list.error} onRetry={list.reload} is_empty={rows.length === 0} empty_title="No Tickets Found" empty_body="Issued tickets appear here.">
        <TableWrapper label="Tickets">
          <table className="data_table">
            <thead><tr><th data-align="left">Ticket</th><th>Plate</th><th>Type</th><th>Slot</th><th>Entry</th><th>Exit</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td data-align="left" title={t.ticket_no}>{t.ticket_no}</td>
                  <td>{t.plate_number}</td>
                  <td>{t.vehicle_type_name}</td>
                  <td title={`${t.level_name}, ${t.area_name}`}>{t.slot_code}</td>
                  <td>{format_datetime(t.entry_at)}</td>
                  <td>{t.exit_at ? format_datetime(t.exit_at) : format_value(null)}</td>
                  <td><StatusTag status={t.status} /></td>
                  <td><IconButton icon="search" label="View Ticket" onClick={() => set_selected(t)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
        <Pagination page={page} page_size={PAGE_SIZE} total={list.data?.meta.total ?? 0} onChange={set_page} />
      </DataBoundary>
      <Modal open={selected !== null} title="Ticket Details" onClose={() => set_selected(null)}>{selected && <TicketSlip ticket={selected} />}</Modal>
    </>
  );
}

export default function TicketsPage() {
  return <RoleGuard><TicketList /></RoleGuard>;
}
