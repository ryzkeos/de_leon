import { EmptyState } from "@/components/common/empty_state";
import { IconButton } from "@/components/common/icon_button";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { format_clock, format_queue_number, full_name } from "@/shared/utils/formatters";
import type { QueueRow } from "@/types/models";

interface QueueTableProps {
  rows: QueueRow[];
  on_remove?: (row: QueueRow) => void;
  can_remove?: (row: QueueRow) => boolean;
}

export function QueueTable({ rows, on_remove, can_remove }: QueueTableProps) {
  if (rows.length === 0) return <EmptyState icon="queue" title="Nobody In Line" body="Finished participants join the queue here." />;
  return (
    <TableWrapper label="Active Queue">
      <table>
        <thead>
          <tr>
            <th data-align="center">Queue</th>
            <th>Ticket</th>
            <th>Name</th>
            <th data-align="center">Booth</th>
            <th data-align="center">Status</th>
            <th data-align="center">Expires</th>
            {on_remove ? <th data-align="center">Actions</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const name = full_name(row.first_name, row.last_name);
            return (
              <tr key={row.id}>
                <td data-align="center" data-numeric>{format_queue_number(row.queue_number)}</td>
                <td>{row.ticket_number}</td>
                <td title={name}>{name}</td>
                <td data-align="center">{row.booth_number ?? "Pending"}</td>
                <td data-align="center"><StatusTag value={row.status} /></td>
                <td data-align="center" data-numeric>{format_clock(row.expires_at)}</td>
                {on_remove ? (
                  <td data-align="center">
                    <span className="table_actions">
                      <IconButton icon="trash" label="Remove From Queue" danger disabled={can_remove ? !can_remove(row) : false} reason="This booth is not yours" onClick={() => on_remove(row)} />
                    </span>
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableWrapper>
  );
}
