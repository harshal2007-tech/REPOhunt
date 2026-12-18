import { loadEnv, log } from "./_env";

loadEnv();
const per = Number(process.argv.find((a) => a.startsWith("--per-category="))?.split("=")[1] ?? 24);
const { runReadmeAnalysis } = await import("@/lib/github/jobs");
const res = await runReadmeAnalysis({ log, perCategory: per });
log(`README analysis ${res.status}: ${res.message} (${res.requests} API requests)`);
