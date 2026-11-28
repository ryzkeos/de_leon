"use client";
import { useState } from "react";
import { Button } from "@/components/common/button";
import { DetailList } from "@/components/common/detail_list";
import { ResponsiveLabel } from "@/components/common/responsive_label";
import { Modal } from "@/components/common/modal";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/error_utils";
import { use_auth } from "@/state/auth_context";
import type { BoardArea, BoardLevel, BoardSlot } from "@/types/api";

interface Props { slot: BoardSlot; area: BoardArea; level: BoardLevel; onClose: () => void; onChanged: () => void }

export function BlockedSlotDialog({ slot, area, level, onClose, onChanged }: Props) {
  const { user } = use_auth();
  const toast = use_toast();
  const [busy, set_busy] = useState(false);
  const can_release = user?.role !== "attendant";
  const release = async () => {
    set_busy(true);
    try {
      await api_data(`/parking/slots/${slot.id}/status`, { method: "PATCH", body: { status: "available" } });
      toast.show("success", "Slot Is Available Again");
      onChanged();
      onClose();
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };
  return (
    <Modal open title={`Slot ${slot.code} Not Accessible`} onClose={onClose} footer={<><Button onClick={onClose}>Close</Button>{can_release && <Button variant="primary" loading={busy} onClick={release}><ResponsiveLabel long="Mark Available" short="Release" /></Button>}</>}>
      <DetailList items={[["Level", level.name], ["Area", area.name], ["Slot", slot.code], ["Reason", slot.inaccessible_reason]]} />
    </Modal>
  );
}
