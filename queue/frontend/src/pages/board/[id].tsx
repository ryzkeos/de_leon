import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { BOARD_POLL_MS } from "@/config/app_config";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { format_number, format_queue_number } from "@/shared/utils/formatters";
import type { BoardBooth } from "@/types/models";

interface BoardData {
  event: { id: number; code: string; title: string; status: string } | null;
  booths: BoardBooth[];
  unassigned_count: number;
  served_count: number;
}

const CLOCK = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });

function BoardRow({ booth }: { booth: BoardBooth }) {
  const serving = booth.now_serving !== null;
  return (
    <div className={["board_row", serving ? "board_row_live" : "", booth.status === "closed" ? "board_row_closed" : ""].join(" ")} role="row">
      <div className="board_cell board_cell_booth" role="cell">
        <h2>{format_text(booth.name)}</h2>
        <StatusTag value={booth.status} />
      </div>
      <div className="board_cell board_cell_now" role="cell" aria-live="polite">
        {serving ? <span className="board_number">{format_queue_number(booth.now_serving)}</span> : <span className="board_idle">{format_text(booth.status === "closed" ? "Booth Closed" : "No Call Yet")}</span>}
      </div>
      <div className="board_cell board_cell_next" role="cell">
        <span className="board_cell_label">{format_text("Next")}</span>
        {booth.next_up.length === 0 ? <span className="board_idle">{format_text("No One Waiting")}</span> : booth.next_up.map((number) => <span key={number} className="board_chip">{format_queue_number(number)}</span>)}
      </div>
      <div className="board_cell board_cell_waiting" role="cell">
        <span className="board_waiting_count">{format_number(booth.waiting_count)}</span>
        <span className="board_cell_label">{format_text("Waiting")}</span>
      </div>
    </div>
  );
}

export default function BoardPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const board = use_async_data((signal) => (id ? api_get<BoardData>(`/board/${id}`, signal) : Promise.reject(new DOMException("wait", "AbortError"))), [id], BOARD_POLL_MS);
  const data = board.data;
  const [updated, set_updated] = useState<Date | null>(null);

  useEffect(() => {
    if (data) set_updated(new Date());
  }, [data]);

  const serving_count = data?.booths.filter((booth) => booth.now_serving !== null).length ?? 0;
  const waiting_total = (data?.booths.reduce((sum, booth) => sum + booth.waiting_count, 0) ?? 0) + (data?.unassigned_count ?? 0);

  return (
    <main id="main" className="board_frame">
      {board.status === "loading" ? <Skeleton rows={4} height="5rem" /> : null}
      {board.status === "error" ? <ErrorState message={board.error?.message ?? ""} onRetry={board.reload} /> : null}
      {board.status === "success" && data && !data.event ? <EmptyState icon="monitor" title="Board Not Available" body="This event is not live yet." /> : null}
      {data?.event ? (
        <>
          <header className="board_head">
            <div className="board_title">
              <h1>{format_text(data.event.title)}</h1>
              <p className="muted">{format_text("Live queue board")}</p>
            </div>
            <div className="board_meta">
              <StatusTag value={data.event.status} />
              <span className="board_live"><span className="board_dot" aria-hidden="true" />{format_text("Live")}{updated ? ` · ${CLOCK.format(updated)}` : ""}</span>
              <Link href="/board" className="board_link">{format_text("All Events")}</Link>
            </div>
          </header>

          <div className="board_summary" aria-label="Summary">
            <span><strong>{serving_count}</strong> {format_text("Now Serving")}</span>
            <span><strong>{format_number(waiting_total)}</strong> {format_text("Waiting")}</span>
            <span><strong>{format_number(data.served_count)}</strong> {format_text("Claimed")}</span>
          </div>

          {data.booths.length === 0 ? <EmptyState icon="booth" title="No Booths" /> : (
            <div className="board_panel" role="table" aria-label="Booth queue">
              <div className="board_columns" role="row">
                <span role="columnheader">{format_text("Booth")}</span>
                <span role="columnheader">{format_text("Now Serving")}</span>
                <span role="columnheader">{format_text("Next In Line")}</span>
                <span role="columnheader">{format_text("Waiting")}</span>
              </div>
              {data.booths.map((booth) => <BoardRow key={booth.id} booth={booth} />)}
            </div>
          )}
          {data.unassigned_count > 0 ? <p className="muted board_note">{format_number(data.unassigned_count)} {format_text("Numbers Wait For An Open Booth")}</p> : null}
        </>
      ) : null}
    </main>
  );
}
