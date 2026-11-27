import { ENV } from "./config/environment";
import { seed_database } from "./infrastructure/database/seed";
import { app } from "./app";

const seeded = seed_database();
if (seeded.admin_password) {
  console.log(`first admin created. username: admin  password: ${seeded.admin_password}`);
  console.log("change this password after the first login.");
}

app.listen(ENV.port, ENV.host, () => {
  console.log(`parking api listening on http://${ENV.host}:${ENV.port}`);
});
