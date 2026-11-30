import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { Button } from "@/components/common/button";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { AuthLayout } from "@/layouts/auth_layout";
import { apply_api_error } from "@/shared/utils/form_utils";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";

export default function SignupPage() {
  const { register, user, ready } = use_auth();
  const router = useRouter();
  const toast = use_toast();
  const [values, set_values] = useState({ first_name: "", last_name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  useEffect(() => {
    if (ready && user) void router.replace("/home");
  }, [ready, user, router]);

  const set = (key: keyof typeof values) => (value: string) => set_values((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (values.password !== values.confirm) {
      set_errors({ confirm: "Passwords do not match." });
      return;
    }
    set_busy(true);
    set_errors({});
    try {
      await register({ first_name: values.first_name, last_name: values.last_name, email: values.email, phone: values.phone || null, password: values.password });
      await router.replace("/profile?welcome=1");
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth_card auth_card_plain">
        <div>
          <h1>{format_text("Create Account")}</h1>
          <p className="muted">{format_text("Register once and join any event.")}</p>
        </div>
        <form onSubmit={(event) => void submit(event)} noValidate>
          <TextField label="First Name" autoComplete="given-name" value={values.first_name} onChange={set("first_name")} error={errors.first_name} />
          <TextField label="Last Name" autoComplete="family-name" value={values.last_name} onChange={set("last_name")} error={errors.last_name} />
          <TextField label="Email" type="email" autoComplete="email" value={values.email} onChange={set("email")} error={errors.email} />
          <TextField label="Phone" type="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} error={errors.phone} />
          <TextField label="Password" type="password" autoComplete="new-password" value={values.password} onChange={set("password")} error={errors.password} />
          <TextField label="Confirm Password" type="password" autoComplete="new-password" value={values.confirm} onChange={set("confirm")} error={errors.confirm} />
          <Button type="submit" variant="primary" loading={busy}>Create Account</Button>
        </form>
        <p className="auth_alt muted">{format_text("Already registered?")} <Link href="/login">{format_text("Log In")}</Link></p>
      </div>
    </AuthLayout>
  );
}
