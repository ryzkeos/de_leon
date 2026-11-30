import { useRef, useState } from "react";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { IconButton } from "@/components/common/icon_button";
import { Modal } from "@/components/common/modal";
import { use_toast } from "@/components/common/toast";
import { Avatar } from "@/components/feature/avatar";
import { api_put, api_request } from "@/services/api_service";
import { error_message } from "@/shared/utils/form_utils";
import { AVATAR_MAX_FILE_BYTES, AVATAR_TYPES, square_resize } from "@/shared/utils/image_utils";

interface AvatarEditorProps {
  user: { id: number; first_name: string; last_name: string; avatar_version: number };
  on_changed: () => void;
}

export function AvatarEditor({ user, on_changed }: AvatarEditorProps) {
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
    <div className="avatar_editor">
      <div className="avatar_frame">
        <Avatar user={user} size="7rem" />
        <span className="avatar_edit_button">
          <IconButton icon="edit" label={user.avatar_version > 0 ? "Change Photo" : "Add Photo"} onClick={() => input.current?.click()} />
        </span>
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void on_pick(event)} tabIndex={-1} aria-hidden="true" />
      {user.avatar_version > 0 ? <Button variant="text" onClick={() => set_remove_open(true)}>Remove Photo</Button> : null}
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
