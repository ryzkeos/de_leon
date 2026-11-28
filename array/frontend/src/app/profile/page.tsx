"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { DetailList } from "@/components/common/detail_list";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_text } from "@/shared/utils/format_text";
import { format_datetime } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";

function Profile() {
  const { user } = use_auth();
  const toast = use_toast();
  const [current, set_current] = useState("");
  const [next_password, set_next_password] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (!current) next.current_password = "Enter Your Current Password";
    if (next_password.length < 8) next.new_password = "Use At Least 8 Characters";
    set_errors(next);
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      await api_data("/auth/change_password", { method: "POST", body: { current_password: current, new_password: next_password } });
      toast.show("success", "Password Changed");
      set_current(""); set_next_password("");
    } catch (error) {
      apply_api_error(error, set_errors, (m) => toast.show("error", m));
    } finally {
      set_busy(false);
    }
  };

  return (
    <>
      <PageHead title="Profile" subtitle="Your account details." />
      <Row justify="center" wrap className="card_grid">
        <section className="card">
          <SectionHead title="Account" />
          {user && <DetailList items={[["Full Name", user.full_name], ["Employee No", user.employee_no], ["Username", user.username], ["Role", format_text(user.role)], ["Email", user.email], ["Phone", user.phone], ["Last Login", format_datetime(user.last_login_at)]]} />}
        </section>
        <form className="card" onSubmit={save} noValidate>
          <SectionHead title="Change Password" />
          <div>
            <TextField label="Current Password" type="password" value={current} onChange={set_current} error={errors.current_password} autoComplete="current-password" />
            <TextField label="New Password" type="password" value={next_password} onChange={set_next_password} error={errors.new_password} autoComplete="new-password" />
          </div>
          <Row justify="between"><Button type="submit" variant="primary" loading={busy}>Save Password</Button></Row>
        </form>
      </Row>
    </>
  );
}

export default function ProfilePage() {
  return <RoleGuard><Profile /></RoleGuard>;
}
