import { Icon } from "@/components/common/icon";
import { format_text } from "@/shared/utils/format_text";
import type { BoardSlot } from "@/types/api";

const CELL_ICONS = { available: "check", occupied: "car", inaccessible: "alert" } as const;

interface SlotCellProps { slot: BoardSlot; disabled?: boolean; disabled_reason?: string; onPick: () => void }

export function SlotCell({ slot, disabled = false, disabled_reason, onPick }: SlotCellProps) {
  const caption = slot.status === "occupied" ? slot.plate_number ?? "Occupied" : slot.status === "available" ? "Free" : "Blocked";
  const hint = disabled ? disabled_reason : slot.status === "occupied" ? `Occupied by ${slot.plate_number}. Open to take payment` : slot.status === "available" ? "Free. Open to issue a ticket" : `Not accessible${slot.inaccessible_reason ? `: ${slot.inaccessible_reason}` : ""}`;
  return (
    <button type="button" className={`slot_cell slot_cell_${slot.status}`} disabled={disabled} title={hint} aria-label={`Slot ${slot.code}, ${format_text(slot.status)}${slot.plate_number ? `, ${slot.plate_number}` : ""}`} onClick={onPick}>
      <Icon name={CELL_ICONS[slot.status]} size={16} />
      <strong>{slot.code}</strong>
      <small>{caption}</small>
    </button>
  );
}
