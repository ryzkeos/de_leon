import { useState } from "react";
import { DateField } from "@/components/common/date_field";
import { SelectField } from "@/components/common/select_field";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { EditableCard } from "@/components/feature/editable_card";
import { InfoList } from "@/components/feature/info_list";
import { api_post, api_put } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/form_utils";
import { format_date } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { Profile } from "@/types/models";

const SEX_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
  { value: "undisclosed", label: "Prefer Not To Say" },
];

type Section = "personal" | "contact" | "emergency" | "password" | null;

function to_draft(profile: Profile) {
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

export function ProfileSections({ profile, on_saved }: { profile: Profile; on_saved: () => void }) {
  const toast = use_toast();
  const { refresh } = use_auth();
  const is_participant = profile.role === "participant";
  const [editing, set_editing] = useState<Section>(null);
  const [draft, set_draft] = useState(() => to_draft(profile));
  const [passwords, set_passwords] = useState({ current_password: "", new_password: "" });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  const set = (key: keyof typeof draft) => (value: string) => set_draft((current) => ({ ...current, [key]: value }));

  function open(section: Section) {
    set_draft(to_draft(profile));
    set_passwords({ current_password: "", new_password: "" });
    set_errors({});
    set_editing(section);
  }

  async function save_profile() {
    set_busy(true);
    set_errors({});
    try {
      await api_put("/profile", {
        ...draft,
        phone: draft.phone || null,
        birth_date: draft.birth_date || null,
        sex: draft.sex || null,
        emergency_contact_phone: draft.emergency_contact_phone || null,
      });
      await refresh();
      toast("Saved.");
      set_editing(null);
      on_saved();
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  async function save_password() {
    set_busy(true);
    set_errors({});
    try {
      await api_post("/auth/change_password", passwords);
      toast("Password changed.");
      set_editing(null);
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  const common = { busy };
  const sex_label = SEX_OPTIONS.find((option) => option.value === profile.sex)?.label;

  return (
    <div className="info_grid">
      <EditableCard
        {...common}
        title="Personal Details"
        icon="user"
        editing={editing === "personal"}
        on_edit={() => open("personal")}
        on_cancel={() => set_editing(null)}
        on_submit={() => void save_profile()}
        view={<InfoList items={[
          { label: "First Name", value: profile.first_name },
          { label: "Last Name", value: profile.last_name },
          ...(is_participant ? [{ label: "Birth Date", value: profile.birth_date ? format_date(profile.birth_date) : null, required: true }, { label: "Sex", value: sex_label, required: true }] : []),
        ]} />}
        form={
          <div className="form_grid">
            <TextField label="First Name" autoComplete="given-name" value={draft.first_name} onChange={set("first_name")} error={errors.first_name} />
            <TextField label="Last Name" autoComplete="family-name" value={draft.last_name} onChange={set("last_name")} error={errors.last_name} />
            {is_participant ? (
              <>
                <DateField label="Birth Date" min_year={1900} max_year={new Date().getFullYear()} value={draft.birth_date} onChange={set("birth_date")} error={errors.birth_date} />
                <SelectField label="Sex" value={draft.sex} onChange={set("sex")} options={SEX_OPTIONS} placeholder="Select" error={errors.sex} />
              </>
            ) : null}
          </div>
        }
      />

      <EditableCard
        {...common}
        title="Contact"
        icon="tag"
        editing={editing === "contact"}
        on_edit={() => open("contact")}
        on_cancel={() => set_editing(null)}
        on_submit={() => void save_profile()}
        view={<InfoList items={[
          { label: "Email", value: profile.email },
          { label: "Phone", value: profile.phone, required: is_participant },
          ...(is_participant ? [{ label: "Address", value: profile.address }] : []),
        ]} />}
        form={
          <div className="form_grid">
            <TextField label="Email" type="email" autoComplete="email" value={draft.email} onChange={set("email")} error={errors.email} />
            <TextField label="Phone" type="tel" autoComplete="tel" value={draft.phone} onChange={set("phone")} error={errors.phone} />
            {is_participant ? <TextField className="field_wide" label="Address" autoComplete="street-address" value={draft.address} onChange={set("address")} error={errors.address} /> : null}
          </div>
        }
      />

      {is_participant ? (
        <EditableCard
          {...common}
          title="Emergency Contact"
          icon="alert"
          editing={editing === "emergency"}
          on_edit={() => open("emergency")}
          on_cancel={() => set_editing(null)}
          on_submit={() => void save_profile()}
          view={<InfoList items={[
            { label: "Name", value: profile.emergency_contact_name, required: true },
            { label: "Phone", value: profile.emergency_contact_phone, required: true },
          ]} />}
          form={
            <div className="form_grid">
              <TextField label="Contact Name" value={draft.emergency_contact_name} onChange={set("emergency_contact_name")} error={errors.emergency_contact_name} />
              <TextField label="Contact Phone" type="tel" value={draft.emergency_contact_phone} onChange={set("emergency_contact_phone")} error={errors.emergency_contact_phone} />
            </div>
          }
        />
      ) : null}

      <EditableCard
        {...common}
        title="Password"
        icon="eye_off"
        editing={editing === "password"}
        save_label="Update Password"
        on_edit={() => open("password")}
        on_cancel={() => set_editing(null)}
        on_submit={() => void save_password()}
        view={<InfoList items={[{ label: "Password", value: "••••••••" }]} />}
        form={
          <div className="form_grid">
            <TextField label="Current Password" type="password" autoComplete="current-password" value={passwords.current_password} onChange={(value) => set_passwords((c) => ({ ...c, current_password: value }))} error={errors.current_password} />
            <TextField label="New Password" type="password" autoComplete="new-password" value={passwords.new_password} onChange={(value) => set_passwords((c) => ({ ...c, new_password: value }))} error={errors.new_password} />
          </div>
        }
      />
    </div>
  );
}
