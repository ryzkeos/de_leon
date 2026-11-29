"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoginVisual } from "@/components/auth/login_visual";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Icon } from "@/components/common/icon";
import { Row } from "@/components/common/row";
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
    if (!username.trim()) next.username = "Enter Your Username Or Email";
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
    <div className="login_layout">
      <LoginVisual />
      <main className="login_panel">
        <div className="auth_theme"><ThemeToggle /></div>
        <form className="login_card" onSubmit={submit} noValidate>
          <div className="login_card_head">
            <span className="login_mobile_mark"><Icon name="car" size={28} /></span>
            <h1>Welcome Back</h1>
            <p className="muted">Log in to {APP_NAME} to manage slots, tickets and payments.</p>
          </div>
          {message && <Banner kind="error">{message}</Banner>}
          <div>
            <TextField label="Username Or Email" value={username} onChange={set_username} error={errors.username} autoComplete="username" autoCapitalize="none" />
            <TextField label="Password" type="password" value={password} onChange={set_password} error={errors.password} autoComplete="current-password" />
          </div>
          <Row justify="between" fill><Button type="submit" variant="primary" icon="log_in" loading={busy}>Log In</Button></Row>
          <p className="muted login_help">Forgot your password? Ask an administrator to reset it.</p>
        </form>
      </main>
    </div>
  );
}
