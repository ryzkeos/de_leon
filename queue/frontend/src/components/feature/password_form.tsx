import { useState } from "react";
import { Button } from "@/components/common/button";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_post } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/form_utils";

export function PasswordForm() {
  const toast = use_toast();
  const [values, set_values] = useState({ current_password: "", new_password: "" });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    set_errors({});
    try {
      await api_post("/auth/change_password", values);
      set_values({ current_password: "", new_password: "" });
      toast("Password changed.");
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <form className="card" onSubmit={(event) => void submit(event)} noValidate>
      <SectionHead title="Password" />
      <div className="form_grid">
        <TextField label="Current Password" type="password" autoComplete="current-password" value={values.current_password} onChange={(value) => set_values((c) => ({ ...c, current_password: value }))} error={errors.current_password} />
        <TextField label="New Password" type="password" autoComplete="new-password" value={values.new_password} onChange={(value) => set_values((c) => ({ ...c, new_password: value }))} error={errors.new_password} />
      </div>
      <Row justify="between"><Button type="submit" loading={busy} disabled={!values.current_password || !values.new_password}>Update Password</Button></Row>
    </form>
  );
}
