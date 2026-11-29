import { ensure_admin, print_admin_login } from "./ensure_admin.js";
import { SAMPLE_PASSWORD, clear_samples, load_samples } from "./sample_data.js";

const admin_id = ensure_admin();
clear_samples();
const sample = load_samples(admin_id);

console.log("mockup data loaded: 4 events, 3 staff, 40 participants");
console.log("");
console.log("logins:");
print_admin_login();
console.log(`  staff        ${sample.staff[0]}  ${SAMPLE_PASSWORD}  (runs booth 1)`);
console.log(`  participant  ${sample.participants[0]}  ${SAMPLE_PASSWORD}  (has a ticket in the queue)`);
console.log("");
console.log("wipe everything with: npm run seed:reset");
