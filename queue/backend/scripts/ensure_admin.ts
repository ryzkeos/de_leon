import { env } from "../src/config/environment.js";
import { hash_password } from "../src/core/security/password.js";
import { db } from "../src/infrastructure/database/database_client.js";
import { now_iso } from "../src/shared/utils/time_utils.js";

export function ensure_admin(): number {
  const email = env.seed_admin_email.toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: number } | undefined;
  if (existing) {
    console.log(`admin exists: ${email}`);
    return existing.id;
  }
  const parts = env.seed_admin_name.trim().split(/\s+/);
  const last_name = parts.length > 1 ? (parts.pop() as string) : "Admin";
  const first_name = parts.join(" ") || "Site";
  const now = now_iso();
  const result = db
    .prepare(
      `INSERT INTO users (first_name, last_name, email, phone, password_hash, role, active, created_at, updated_at)
       VALUES (?, ?, ?, NULL, ?, 'admin', 1, ?, ?)`,
    )
    .run(first_name, last_name, email, hash_password(env.seed_admin_password), now, now);
  console.log(`admin created: ${first_name} ${last_name}`);
  return Number(result.lastInsertRowid);
}

export function print_admin_login(): void {
  console.log(`  admin        ${env.seed_admin_email.toLowerCase()}  ${env.seed_admin_password}`);
}
