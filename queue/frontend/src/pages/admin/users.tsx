import { useEffect, useState } from "react";
import { Row } from "@/components/common/row";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { UserForm } from "@/components/feature/user_form";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_date, full_name } from "@/shared/utils/formatters";
import type { ManagedUser } from "@/types/models";

const PAGE_SIZE = 15;
const ROLE_FILTER = [
  { value: "participant", label: "Participant" },
  { value: "staff", label: "Staff" },
  { value: "admin", label: "Admin" },
];

export default function AdminUsersPage() {
  const [search, set_search] = useState("");
  const [debounced, set_debounced] = useState("");
  const [role, set_role] = useState("");
  const [offset, set_offset] = useState(0);
  const [form, set_form] = useState<{ user: ManagedUser | null } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      set_debounced(search.trim());
      set_offset(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const users = use_async_data(
    (signal) => api_get<{ users: ManagedUser[]; total: number }>(`/users${query_string({ q: debounced, role, limit: PAGE_SIZE, offset })}`, signal),
    [debounced, role, offset],
  );
  const total = users.data?.total ?? 0;
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  const page = Math.min(Math.floor(offset / PAGE_SIZE) + 1, pages);

  return (
    <AppLayout roles={["admin"]}>
      <PageHead title="Users" subtitle="Manage admins, staff, and participants." actions={<Button variant="primary" icon="plus" onClick={() => set_form({ user: null })}>New User</Button>} />
      <div className="filter_row">
        <TextField label="Search Users" type="search" value={search} onChange={set_search} />
        <SelectField label="Role" value={role} onChange={(value) => { set_role(value); set_offset(0); }} options={ROLE_FILTER} placeholder="All" />
      </div>
      {users.status === "loading" ? <Skeleton rows={6} /> : null}
      {users.status === "error" ? <ErrorState message={users.error?.message ?? ""} onRetry={users.reload} /> : null}
      {users.status === "success" && (users.data?.users.length ?? 0) === 0 ? <EmptyState icon="users" title="No Users Found" body="Try another search or filter." /> : null}
      {users.status === "success" && (users.data?.users.length ?? 0) > 0 ? (
        <>
          <TableWrapper label="Users">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th data-align="center">Phone</th>
                  <th data-align="center">Role</th>
                  <th data-align="center">Status</th>
                  <th data-align="center">Joined</th>
                  <th data-align="center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.data!.users.map((item) => {
                  const name = full_name(item.first_name, item.last_name);
                  return (
                    <tr key={item.id}>
                      <td title={name}>{name}</td>
                      <td title={item.email}>{item.email}</td>
                      <td data-align="center">{item.phone ?? "None"}</td>
                      <td data-align="center"><StatusTag value={item.role} /></td>
                      <td data-align="center"><StatusTag value={item.active ? "active" : "inactive"} /></td>
                      <td data-align="center" data-numeric>{format_date(item.created_at)}</td>
                      <td data-align="center"><span className="table_actions"><IconButton icon="edit" label="Edit User" onClick={() => set_form({ user: item })} /></span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrapper>
          <Row justify="between">
            <Button disabled={offset === 0} onClick={() => set_offset(Math.max(offset - PAGE_SIZE, 0))}>Previous</Button>
            <span className="pager_label muted" aria-live="polite">{page} / {pages}</span>
            <Button disabled={offset + PAGE_SIZE >= total} onClick={() => set_offset(offset + PAGE_SIZE)}>Next</Button>
          </Row>
        </>
      ) : null}
      {form ? (
        <UserForm
          key={form.user?.id ?? "new_user"}
          initial={form.user}
          onClose={() => set_form(null)}
          onSaved={() => {
            set_form(null);
            users.reload();
          }}
        />
      ) : null}
    </AppLayout>
  );
}
