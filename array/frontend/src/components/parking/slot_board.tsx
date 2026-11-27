import { SectionHead } from "@/components/common/section_head";
import { format_number } from "@/shared/utils/formatters";
import type { BoardArea, BoardLevel, BoardSlot } from "@/types/api";
import { SlotCell } from "./slot_cell";
import { SlotGrid } from "./slot_grid";

interface SlotBoardProps { levels: BoardLevel[]; onPick: (slot: BoardSlot, area: BoardArea, level: BoardLevel) => void }

function count(area: BoardArea, status: BoardSlot["status"]) {
  return area.slots.filter((slot) => slot.status === status).length;
}

export function SlotBoard({ levels, onPick }: SlotBoardProps) {
  return (
    <>
      {levels.map((level) => (
        <section key={level.id} className="card" aria-label={level.name}>
          <SectionHead title={level.name} note={level.is_active ? undefined : "Closed"} />
          {level.areas.length === 0 && <p className="muted">No areas on this level yet.</p>}
          {level.areas.map((area) => (
            <div key={area.id} className="area_block">
              <SectionHead title={`${area.name} (${area.vehicle_type_name})`} note={`${format_number(count(area, "available"))} Free Of ${format_number(area.slots.length)}`} />
              {area.slots.length === 0 ? (
                <p className="muted">No slots in this area yet.</p>
              ) : (
                <SlotGrid count={area.slots.length}>
                  {area.slots.map((slot) => (
                    <li key={slot.id}>
                      <SlotCell slot={slot} disabled={!level.is_active && slot.status === "available"} disabled_reason="Level is closed" onPick={() => onPick(slot, area, level)} />
                    </li>
                  ))}
                </SlotGrid>
              )}
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
