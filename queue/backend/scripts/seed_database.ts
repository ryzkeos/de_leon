import { env } from "../src/config/environment.js";
import { hash_password } from "../src/core/security/password.js";
import { db } from "../src/infrastructure/database/database_client.js";
import { now_iso } from "../src/shared/utils/time_utils.js";

if (!env.seed_admin_email || env.seed_admin_password.length < 8) {
  console.error("set seed_admin_email and seed_admin_password in .env first");
  process.exit(1);
}

const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(env.seed_admin_email.toLowerCase());
if (existing) {
  console.log("admin already exists");
} else {
  const now = now_iso();
  db.prepare(
    `INSERT INTO users (first_name, last_name, email, phone, password_hash, role, active, created_at, updated_at)
     VALUES ('Site', 'Admin', ?, NULL, ?, 'admin', 1, ?, ?)`,
  ).run(env.seed_admin_email.toLowerCase(), hash_password(env.seed_admin_password), now, now);
  console.log("admin created");
}
