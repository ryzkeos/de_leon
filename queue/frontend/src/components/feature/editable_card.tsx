import type { ReactNode } from "react";
import { Button } from "@/components/common/button";
import { Icon, type IconName } from "@/components/common/icon";
import { IconButton } from "@/components/common/icon_button";
import { Row } from "@/components/common/row";
import { format_text } from "@/shared/utils/format_text";

interface EditableCardProps {
  title: string;
  icon: IconName;
  editing: boolean;
  busy: boolean;
  on_edit: () => void;
  on_cancel: () => void;
  on_submit: () => void;
  view: ReactNode;
  form: ReactNode;
  save_label?: string;
}

export function EditableCard({ title, icon, editing, busy, on_edit, on_cancel, on_submit, view, form, save_label = "Save" }: EditableCardProps) {
  return (
    <section className={["info_card", editing ? "info_card_editing" : ""].join(" ")} aria-label={title}>
      <header className="info_card_head">
        <span className="info_card_icon"><Icon name={icon} size={18} /></span>
        <h2>{format_text(title)}</h2>
        {editing ? null : <IconButton icon="edit" label={`Edit ${title}`} onClick={on_edit} />}
      </header>
      {editing ? (
        <form className="info_form" onSubmit={(event) => { event.preventDefault(); on_submit(); }} noValidate>
          {form}
          <Row justify="between">
            <Button onClick={on_cancel} disabled={busy}>Cancel</Button>
            <Button type="submit" variant="primary" loading={busy}>{save_label}</Button>
          </Row>
        </form>
      ) : (
        view
      )}
    </section>
  );
}
