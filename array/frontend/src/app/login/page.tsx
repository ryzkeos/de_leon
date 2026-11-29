"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Row } from "@/components/common/row";
import { Icon } from "@/components/common/icon";
import { TextField } from "@/components/common/text_field";
import { ThemeToggle } from "@/components/navigation/theme_toggle";
import { APP_NAME } from "@/config/app_config";
import { ApiError } from "@/services/api_service";
import { use_auth } from "@/state/auth_context";

export default function LoginPage() {
  const { login, status } = use_auth();
  const router = useRouter();
  const [username, set_username] = useState("");
  const [password, set_password] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [message, set_message] = useState("");
  const [busy, set_busy] = useState(false);

  useEffect(() => { if (status === "authenticated") router.replace("/"); }, [status, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (!username.trim()) next.username = "Enter Your Username";
    if (!password) next.password = "Enter Your Password";
    set_errors(next);
    set_message("");
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      await login(username.trim(), password);
      router.replace("/");
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length) set_errors(error.fields);
      else set_message(error instanceof ApiError ? error.message : "Something Went Wrong. Try Again Later");
    } finally {
      set_busy(false);
    }
  };

  return (
    <div className="auth_page">
      <div className="auth_theme"><ThemeToggle /></div>
      <form className="card auth_card" onSubmit={submit} noValidate>
        <div style={{ display: "grid", justifyItems: "center", gap: "0.5rem" }}>
          <span className="state_badge"><Icon name="car" size={32} /></span>
          <h1>{APP_NAME}</h1>
          <p className="muted">Log in to manage entrance, exit and payments.</p>
        </div>
        {message && <Banner kind="error">{message}</Banner>}
        <div>
          <TextField label="Username Or Email" value={username} onChange={set_username} error={errors.username} autoComplete="username" autoCapitalize="none" />
          <TextField label="Password" type="password" value={password} onChange={set_password} error={errors.password} autoComplete="current-password" />
        </div>
        <Row justify="between" fill><Button type="submit" variant="primary" loading={busy}>Log In</Button></Row>
      </form>
    </div>
  );
}
