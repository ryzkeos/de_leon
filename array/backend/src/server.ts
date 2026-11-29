import { ENV } from "./config/environment";
import { create_schema } from "./infrastructure/database/schema";
import { query_one } from "./infrastructure/database/database_connection";
import { app } from "./app";

create_schema();
if (!query_one("SELECT id FROM users LIMIT 1")) {
  console.log("the database has no accounts yet. run npm run seed to create the admin account.");
}

app.listen(ENV.port, ENV.host, () => {
  console.log(`parking api listening on http://${ENV.host}:${ENV.port}`);
});
