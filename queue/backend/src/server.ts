import { env } from "./config/environment.js";
import { build_app } from "./app.js";
import { SWEEP_INTERVAL_MS } from "./shared/constants/domain.js";
import { sweep_expired } from "./modules/queue/queue_service.js";

const app = await build_app();

const timer = setInterval(() => {
  try {
    sweep_expired();
  } catch (error) {
    app.log.error(error);
  }
}, SWEEP_INTERVAL_MS);

app.addHook("onClose", async () => clearInterval(timer));

try {
  await app.listen({ port: env.port, host: env.host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
