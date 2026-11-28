import { useRef, useState } from "react";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { Modal } from "@/components/common/modal";
import { Row } from "@/components/common/row";
import { use_toast } from "@/components/common/toast";
import { Avatar } from "@/components/feature/avatar";
import { api_request, api_put } from "@/services/api_service";
import { error_message } from "@/shared/utils/form_utils";
import { AVATAR_MAX_FILE_BYTES, AVATAR_TYPES, square_resize } from "@/shared/utils/image_utils";

interface AvatarUploaderProps {
  user: { id: number; first_name: string; last_name: string; avatar_version: number };
  on_changed: () => void;
}

export function AvatarUploader({ user, on_changed }: AvatarUploaderProps) {
  const toast = use_toast();
  const input = useRef<HTMLInputElement>(null);
  const [preview, set_preview] = useState<string | null>(null);
  const [busy, set_busy] = useState(false);
  const [remove_open, set_remove_open] = useState(false);

  async function on_pick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) {
      toast("Use a JPG, PNG, or WEBP photo.", "error");
      return;
    }
    if (file.size > AVATAR_MAX_FILE_BYTES) {
      toast("Choose a photo under 8 MB.", "error");
      return;
    }
    try {
      set_preview(await square_resize(file));
    } catch {
      toast("This photo could not be read.", "error");
    }
  }

  async function save() {
    if (!preview) return;
    set_busy(true);
    try {
      await api_put("/profile/avatar", { image: preview });
      set_preview(null);
      toast("Photo updated.");
      on_changed();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  async function remove() {
    set_busy(true);
    try {
      await api_request("DELETE", "/profile/avatar");
      set_remove_open(false);
      toast("Photo removed.");
      on_changed();
    } catch (error) {
      toast(error_message(error), "error");
    } finally {
      set_busy(false);
    }
  }

  return (
    <div className="avatar_block">
      <Avatar user={user} size="8rem" />
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void on_pick(event)} tabIndex={-1} aria-hidden="true" />
      <Row justify="between">
        <Button onClick={() => input.current?.click()}>{user.avatar_version > 0 ? "Change Photo" : "Add Photo"}</Button>
        {user.avatar_version > 0 ? <Button variant="danger" onClick={() => set_remove_open(true)}>Remove</Button> : null}
      </Row>
      <Modal
        open={Boolean(preview)}
        title="Your New Photo"
        onClose={() => set_preview(null)}
        footer={<><Button onClick={() => set_preview(null)} disabled={busy} grow>Cancel</Button><Button variant="primary" loading={busy} onClick={() => void save()} grow>Save Photo</Button></>}
      >
        <div className="avatar_preview">{preview ? <img src={preview} alt="Preview of your new photo" /> : null}</div>
        <p className="muted avatar_hint">The photo is cropped to a square from the center.</p>
      </Modal>
      <ConfirmDialog open={remove_open} title="Remove Photo" message="Your photo will be removed and your initials will show instead." action_label="Remove Photo" danger loading={busy} onConfirm={() => void remove()} onClose={() => set_remove_open(false)} />
    </div>
  );
}
