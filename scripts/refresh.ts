import { loadEnv, log } from "./_env";

loadEnv();
const { runRefresh } = await import("@/lib/github/jobs");
const res = await runRefresh({ log });
log(`Refresh ${res.status}: ${res.message} (${res.requests} API requests)`);
if (res.status === "error") process.exitCode = 1;
