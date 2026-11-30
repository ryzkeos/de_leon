import { db } from "../src/infrastructure/database/database_client.js";

const tables = ["activity_log", "queue_entries", "tickets", "booths", "events", "sessions", "participant_profiles", "users"];

db.transaction(() => {
  for (const table of tables) db.exec(`DELETE FROM ${table}`);
  db.exec(`DELETE FROM sqlite_sequence WHERE name IN (${tables.map((name) => `'${name}'`).join(",")})`);
})();

console.log("database wiped: every user, event, ticket, and queue entry is gone");
console.log("create the admin again with: npm run seed");
