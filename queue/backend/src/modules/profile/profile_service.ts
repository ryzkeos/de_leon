import { z } from "zod";
import { invalid } from "../../core/errors/application_error.js";
import { db } from "../../infrastructure/database/database_client.js";
import { SEX_VALUES } from "../../shared/constants/domain.js";
import type { UserRow } from "../../shared/types/rows.js";
import { now_iso } from "../../shared/utils/time_utils.js";
import { email_field, optional_text, parse_input, phone_field, text_field } from "../../shared/utils/validation.js";

const birth_date_field = z
  .string({ error: "Birth date is required." })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD.")
  .refine((value) => {
    const time = new Date(`${value}T00:00:00Z`).getTime();
    if (Number.isNaN(time)) return false;
    const age_years = (Date.now() - time) / (365.25 * 24 * 3600 * 1000);
    return age_years >= 5 && age_years <= 120;
  }, "Enter a valid birth date.");

export const profile_schema = z.object({
  email: email_field,
  first_name: text_field("First name", 1, 60),
  last_name: text_field("Last name", 1, 60),
  phone: phone_field,
  birth_date: birth_date_field.nullish().transform((value) => value ?? null),
  sex: z.enum(SEX_VALUES, { error: "Pick an option." }).nullish().transform((value) => value ?? null),
  address: optional_text("Address", 300),
  emergency_contact_name: optional_text("Emergency contact name", 120),
  emergency_contact_phone: phone_field,
});

interface ProfileRow {
  birth_date: string | null;
  sex: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
}

export function load_profile(user_id: number) {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(user_id) as UserRow;
  const profile =
    (db.prepare("SELECT * FROM participant_profiles WHERE user_id = ?").get(user_id) as ProfileRow | undefined) ?? {
      birth_date: null,
      sex: null,
      address: null,
      emergency_contact_name: null,
      emergency_contact_phone: null,
    };
  const complete =
    user.role !== "participant" ||
    Boolean(user.phone && profile.birth_date && profile.sex && profile.emergency_contact_name && profile.emergency_contact_phone);
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    avatar_version: user.avatar_version,
    created_at: user.created_at,
    first_name: user.first_name,
    last_name: user.last_name,
    phone: user.phone,
    birth_date: profile.birth_date,
    sex: profile.sex,
    address: profile.address,
    emergency_contact_name: profile.emergency_contact_name,
    emergency_contact_phone: profile.emergency_contact_phone,
    profile_complete: complete,
  };
}

export function save_profile(user_id: number, body: unknown) {
  const input = parse_input(profile_schema, body);
  const taken = db.prepare("SELECT id FROM users WHERE email = ? AND id != ?").get(input.email, user_id);
  if (taken) throw invalid("Some fields need attention.", { email: "This email is already registered." });
  const now = now_iso();
  db.transaction(() => {
    db.prepare("UPDATE users SET first_name = ?, last_name = ?, email = ?, phone = ?, updated_at = ? WHERE id = ?").run(
      input.first_name, input.last_name, input.email, input.phone, now, user_id,
    );
    db.prepare(
      `INSERT INTO participant_profiles (user_id, birth_date, sex, address, emergency_contact_name, emergency_contact_phone, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET birth_date = excluded.birth_date, sex = excluded.sex, address = excluded.address,
         emergency_contact_name = excluded.emergency_contact_name, emergency_contact_phone = excluded.emergency_contact_phone,
         updated_at = excluded.updated_at`,
    ).run(user_id, input.birth_date, input.sex, input.address, input.emergency_contact_name, input.emergency_contact_phone, now);
  })();
  return load_profile(user_id);
}
