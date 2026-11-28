import Link from "next/link";
import { useRouter } from "next/router";
import { EmptyState } from "@/components/common/empty_state";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { BOARD_POLL_MS } from "@/config/app_config";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { format_queue_number } from "@/shared/utils/formatters";
import type { BoardBooth } from "@/types/models";

interface BoardData {
  event: { id: number; code: string; title: string; status: string } | null;
  booths: BoardBooth[];
  unassigned_count: number;
}

export default function BoardPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const board = use_async_data((signal) => (id ? api_get<BoardData>(`/board/${id}`, signal) : Promise.reject(new DOMException("wait", "AbortError"))), [id], BOARD_POLL_MS);
  const data = board.data;

  return (
    <main id="main" className="board_frame">
      {board.status === "loading" ? <Skeleton rows={3} height="10rem" /> : null}
      {board.status === "error" ? <ErrorState message={board.error?.message ?? ""} onRetry={board.reload} /> : null}
      {board.status === "success" && data && !data.event ? <EmptyState icon="monitor" title="Board Not Available" body="This event is not live yet." /> : null}
      {data?.event ? (
        <>
          <PageHead
            title={data.event.title}
            subtitle="Now serving and next in line"
            actions={<><StatusTag value={data.event.status} /><Link href="/board" className="button button_text">{format_text("All Events")}</Link></>}
          />
          {data.booths.length === 0 ? <EmptyState icon="booth" title="No Booths" /> : null}
          <div className="board_grid">
            {data.booths.map((booth) => (
              <section key={booth.id} className={["board_booth", booth.status === "closed" ? "board_booth_closed" : ""].join(" ")} aria-label={booth.name}>
                <div className="card_row"><h2>{format_text(booth.name)}</h2><StatusTag value={booth.status} /></div>
                <div className="board_now" aria-live="polite">{format_queue_number(booth.now_serving)}</div>
                <p className="muted">{booth.waiting_count} {format_text("Waiting")}</p>
                <div className="board_next">{booth.next_up.map((number) => <span key={number}>{format_queue_number(number)}</span>)}</div>
              </section>
            ))}
          </div>
          {data.unassigned_count > 0 ? <p className="muted">{data.unassigned_count} {format_text("Tickets Wait For An Open Booth")}</p> : null}
        </>
      ) : null}
    </main>
  );
}
