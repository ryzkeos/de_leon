"use client";
import { useRef, useState } from "react";
import { Avatar } from "@/components/common/avatar";
import { Button } from "@/components/common/button";
import { Icon } from "@/components/common/icon";
import { Row } from "@/components/common/row";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SOURCE_BYTES = 5 * 1024 * 1024;

interface PhotoUploaderProps { name: string; version: string | null; onFile: (file: File) => void; onRemove: () => void; onError: (message: string) => void }

export function PhotoUploader({ name, version, onFile, onRemove, onError }: PhotoUploaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, set_dragging] = useState(false);

  const accept = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) { onError("Use A PNG, JPEG Or WebP Image"); return; }
    if (file.size > MAX_SOURCE_BYTES) { onError("Use An Image Under 5 MB"); return; }
    onFile(file);
  };

  const on_drop = (event: React.DragEvent) => {
    event.preventDefault();
    set_dragging(false);
    accept(event.dataTransfer.files?.[0]);
  };

  return (
    <div className="photo_uploader">
      <div
        className={`photo_drop ${dragging ? "photo_drop_active" : ""}`}
        onDragEnter={(event) => { event.preventDefault(); set_dragging(true); }}
        onDragOver={(event) => { event.preventDefault(); set_dragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) set_dragging(false); }}
        onDrop={on_drop}
      >
        <span className="photo_frame">
          <Avatar name={name} version={version} size="xl" />
          <button type="button" className="photo_badge" aria-label="Choose A New Photo" title="Choose A New Photo" onClick={() => input.current?.click()}>
            <Icon name="upload" size={18} />
          </button>
        </span>
        {dragging && <span className="photo_drop_hint">Drop To Upload</span>}
      </div>
      <p className="muted photo_hint">Drag a photo here or choose one. PNG, JPEG or WebP, up to 5 MB.</p>
      <Row justify="between" fill>
        <Button icon="upload" variant="primary" onClick={() => input.current?.click()}>Choose</Button>
        <Button icon="trash" disabled={!version} onClick={onRemove}>Remove</Button>
      </Row>
      <input ref={input} type="file" accept={ACCEPTED_TYPES.join(",")} tabIndex={-1} aria-hidden="true" onChange={(event) => { accept(event.target.files?.[0]); event.target.value = ""; }} />
    </div>
  );
}
