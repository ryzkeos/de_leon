import { useRouter } from "next/router";
import { Row } from "@/components/common/row";
import { useEffect, useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { DateField } from "@/components/common/date_field";
import { SectionHead } from "@/components/common/section_head";
import { SelectField } from "@/components/common/select_field";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, api_post, api_put } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/form_utils";
import { use_auth } from "@/state/auth_context";
import type { Profile } from "@/types/models";

const SEX_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
  { value: "undisclosed", label: "Prefer Not To Say" },
];

function ProfileForm({ profile, on_saved }: { profile: Profile; on_saved: () => void }) {
  const toast = use_toast();
  const { refresh } = use_auth();
  const is_participant = profile.role === "participant";
  const [values, set_values] = useState({
    first_name: profile.first_name,
    last_name: profile.last_name,
    phone: profile.phone ?? "",
    birth_date: profile.birth_date ?? "",
    sex: profile.sex ?? "",
    address: profile.address ?? "",
    emergency_contact_name: profile.emergency_contact_name ?? "",
    emergency_contact_phone: profile.emergency_contact_phone ?? "",
  });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const set = (key: keyof typeof values) => (value: string) => set_values((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    set_errors({});
    try {
      await api_put("/profile", {
        ...values,
        phone: values.phone || null,
        birth_date: values.birth_date || null,
        sex: values.sex || null,
        emergency_contact_phone: values.emergency_contact_phone || null,
      });
      await refresh();
      toast("Profile saved.");
      on_saved();
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <form className="card" onSubmit={(event) => void submit(event)} noValidate>
      <SectionHead title="Personal Details" />
      <div className="form_grid">
        <TextField label="First Name" value={values.first_name} onChange={set("first_name")} error={errors.first_name} />
        <TextField label="Last Name" value={values.last_name} onChange={set("last_name")} error={errors.last_name} />
        <TextField label="Phone" type="tel" value={values.phone} onChange={set("phone")} error={errors.phone} />
        {is_participant ? (
          <>
            <DateField label="Birth Date" min_year={1900} max_year={new Date().getFullYear()} value={values.birth_date} onChange={set("birth_date")} error={errors.birth_date} />
            <SelectField label="Sex" value={values.sex} onChange={set("sex")} options={SEX_OPTIONS} placeholder="Select" error={errors.sex} />
            <TextField className="field_wide" label="Address" value={values.address} onChange={set("address")} error={errors.address} />
            <TextField label="Emergency Contact Name" value={values.emergency_contact_name} onChange={set("emergency_contact_name")} error={errors.emergency_contact_name} />
            <TextField label="Emergency Contact Phone" type="tel" value={values.emergency_contact_phone} onChange={set("emergency_contact_phone")} error={errors.emergency_contact_phone} />
          </>
        ) : null}
      </div>
      <Row><Button type="submit" variant="primary" loading={busy}>Save Changes</Button></Row>
    </form>
  );
}

function PasswordForm() {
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
      <SectionHead title="Change Password" />
      <div className="form_grid">
        <TextField label="Current Password" type="password" autoComplete="current-password" value={values.current_password} onChange={(value) => set_values((c) => ({ ...c, current_password: value }))} error={errors.current_password} />
        <TextField label="New Password" type="password" autoComplete="new-password" value={values.new_password} onChange={(value) => set_values((c) => ({ ...c, new_password: value }))} error={errors.new_password} />
      </div>
      <Row><Button type="submit" loading={busy}>Update Password</Button></Row>
    </form>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const profile = use_async_data((signal) => api_get<{ profile: Profile }>("/profile", signal), []);
  const welcome = router.query.welcome === "1";

  useEffect(() => {
    if (profile.data?.profile.profile_complete && welcome) void router.replace("/events");
  }, [profile.data, welcome, router]);

  return (
    <AppLayout>
      <PageHead title="Profile" subtitle="Keep your details current so registration is quick." />
      {profile.status === "loading" ? <Skeleton rows={4} /> : null}
      {profile.status === "error" ? <ErrorState message={profile.error?.message ?? ""} onRetry={profile.reload} /> : null}
      {profile.status === "success" && profile.data ? (
        <>
          {profile.data.profile.role === "participant" && !profile.data.profile.profile_complete ? (
            <Banner kind="warning">Complete every field except address before you register for events.</Banner>
          ) : null}
          <ProfileForm profile={profile.data.profile} on_saved={profile.reload} />
          <PasswordForm />
        </>
      ) : null}
    </AppLayout>
  );
}
