import { Icon } from "@/components/common/icon";
import { Row } from "@/components/common/row";
import { StatusTag } from "@/components/common/status_tag";
import { AvatarEditor } from "@/components/feature/avatar_editor";
import { format_text } from "@/shared/utils/format_text";
import { full_name } from "@/shared/utils/formatters";
import type { Profile } from "@/types/models";

export const REQUIRED_FIELDS: { key: keyof Profile; label: string }[] = [
  { key: "phone", label: "Phone" },
  { key: "birth_date", label: "Birth Date" },
  { key: "sex", label: "Sex" },
  { key: "emergency_contact_name", label: "Emergency Contact" },
  { key: "emergency_contact_phone", label: "Emergency Phone" },
];

const MONTH_YEAR = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });

export function ProfileHero({ profile, on_changed }: { profile: Profile; on_changed: () => void }) {
  const is_participant = profile.role === "participant";
  const missing = REQUIRED_FIELDS.filter((item) => !profile[item.key]);
  const percent = Math.round(((REQUIRED_FIELDS.length - missing.length) / REQUIRED_FIELDS.length) * 100);

  return (
    <section className="profile_hero" aria-label="Profile summary">
      <div className="profile_banner" aria-hidden="true" />
      <div className="profile_hero_body">
        <AvatarEditor user={profile} on_changed={on_changed} />
        <div className="profile_identity">
          <h1>{full_name(profile.first_name, profile.last_name)}</h1>
          <p className="muted" title={profile.email}>{profile.email}</p>
          <Row justify="start" fill={false} wrap>
            <StatusTag value={profile.role} />
            <span className="muted profile_since"><Icon name="calendar" size={14} /> {format_text("Member since")} {MONTH_YEAR.format(new Date(profile.created_at))}</span>
          </Row>
        </div>
        {is_participant ? (
          <div className="profile_progress">
            <Row justify="between" fill={false}>
              <strong>{format_text("Profile Completion")}</strong>
              <span className="profile_percent">{percent}%</span>
            </Row>
            <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Profile completion">
              <div className="meter_fill" style={{ "--meter_value": `${percent}%` } as React.CSSProperties} />
            </div>
            {missing.length === 0 ? (
              <p className="profile_ready"><Icon name="check" size={16} /> {format_text("Ready to register for events")}</p>
            ) : (
              <p className="muted">{format_text("Still needed")}: {missing.map((item) => format_text(item.label)).join(", ")}</p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
