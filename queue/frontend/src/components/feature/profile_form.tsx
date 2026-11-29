import { useMemo, useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { DateField } from "@/components/common/date_field";
import { Row } from "@/components/common/row";
import { SelectField } from "@/components/common/select_field";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_put } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/form_utils";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";
import type { Profile } from "@/types/models";

const SEX_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
  { value: "undisclosed", label: "Prefer Not To Say" },
];

type Values = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  birth_date: string;
  sex: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
};

function to_values(profile: Profile): Values {
  return {
    first_name: profile.first_name,
    last_name: profile.last_name,
    email: profile.email,
    phone: profile.phone ?? "",
    birth_date: profile.birth_date ?? "",
    sex: profile.sex ?? "",
    address: profile.address ?? "",
    emergency_contact_name: profile.emergency_contact_name ?? "",
    emergency_contact_phone: profile.emergency_contact_phone ?? "",
  };
}

const REQUIRED: { key: keyof Values; label: string }[] = [
  { key: "phone", label: "Phone" },
  { key: "birth_date", label: "Birth Date" },
  { key: "sex", label: "Sex" },
  { key: "emergency_contact_name", label: "Emergency Contact Name" },
  { key: "emergency_contact_phone", label: "Emergency Contact Phone" },
];

export function ProfileForm({ profile, on_saved }: { profile: Profile; on_saved: () => void }) {
  const toast = use_toast();
  const { refresh } = use_auth();
  const is_participant = profile.role === "participant";
  const [baseline, set_baseline] = useState<Values>(() => to_values(profile));
  const [values, set_values] = useState<Values>(baseline);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(baseline), [values, baseline]);
  const missing = REQUIRED.filter((item) => !values[item.key].trim());
  const percent = Math.round(((REQUIRED.length - missing.length) / REQUIRED.length) * 100);
  const set = (key: keyof Values) => (value: string) => set_values((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !dirty) return;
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
      set_baseline(values);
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
    <form className="card profile_form" onSubmit={(event) => void submit(event)} noValidate>
      {is_participant ? (
        <div className="meter_block">
          <Row justify="between" fill={false}>
            <strong>{format_text("Profile Completion")}</strong>
            <span className="muted">{percent}%</span>
          </Row>
          <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Profile completion">
            <div className="meter_fill" style={{ "--meter_value": `${percent}%` } as React.CSSProperties} />
          </div>
          {missing.length > 0 ? <p className="muted">{format_text("Still needed")}: {missing.map((item) => format_text(item.label)).join(", ")}</p> : null}
        </div>
      ) : null}
      {is_participant && missing.length > 0 ? <Banner kind="warning">You need these details before you can register for an event.</Banner> : null}

      <fieldset className="form_section">
        <legend>{format_text("Personal Details")}</legend>
        <div className="form_grid">
          <TextField label="First Name" autoComplete="given-name" value={values.first_name} onChange={set("first_name")} error={errors.first_name} />
          <TextField label="Last Name" autoComplete="family-name" value={values.last_name} onChange={set("last_name")} error={errors.last_name} />
          {is_participant ? (
            <>
              <DateField label="Birth Date" min_year={1900} max_year={new Date().getFullYear()} value={values.birth_date} onChange={set("birth_date")} error={errors.birth_date} />
              <SelectField label="Sex" value={values.sex} onChange={set("sex")} options={SEX_OPTIONS} placeholder="Select" error={errors.sex} />
            </>
          ) : null}
        </div>
      </fieldset>

      <fieldset className="form_section">
        <legend>{format_text("Contact")}</legend>
        <div className="form_grid">
          <TextField label="Email" type="email" autoComplete="email" value={values.email} onChange={set("email")} error={errors.email} />
          <TextField label="Phone" type="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} error={errors.phone} />
          {is_participant ? <TextField className="field_wide" label="Address" autoComplete="street-address" value={values.address} onChange={set("address")} error={errors.address} /> : null}
        </div>
      </fieldset>

      {is_participant ? (
        <fieldset className="form_section">
          <legend>{format_text("Emergency Contact")}</legend>
          <div className="form_grid">
            <TextField label="Contact Name" value={values.emergency_contact_name} onChange={set("emergency_contact_name")} error={errors.emergency_contact_name} />
            <TextField label="Contact Phone" type="tel" value={values.emergency_contact_phone} onChange={set("emergency_contact_phone")} error={errors.emergency_contact_phone} />
          </div>
        </fieldset>
      ) : null}

      <div className="save_bar">
        <Row justify="between">
          <Button disabled={!dirty || busy} onClick={() => { set_values(baseline); set_errors({}); }}>Discard</Button>
          <Button type="submit" variant="primary" loading={busy} disabled={!dirty}>Save Changes</Button>
        </Row>
      </div>
    </form>
  );
}
