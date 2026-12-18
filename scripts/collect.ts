import { loadEnv, log } from "./_env";

loadEnv();

const args = process.argv.slice(2);
const pages = Number(args.find((a) => a.startsWith("--pages="))?.split("=")[1] ?? 1);
const only = args.find((a) => a.startsWith("--only="))?.split("=")[1]?.split(",");
const skipReadmes = args.includes("--no-readmes");

const { hasToken } = await import("@/lib/github/client");
const { runDiscovery, runReadmeAnalysis } = await import("@/lib/github/jobs");

if (!hasToken()) log("No GITHUB_TOKEN found — running unauthenticated (10 searches/min). This will be slow.");
log(`Collecting repositories across categories (pages per query: ${pages})…`);
const res = await runDiscovery({ log, pages, only });
log(`Discovery ${res.status}: ${res.message} (${res.requests} API requests)`);

if (!skipReadmes && res.status !== "error") {
  log("Analysing READMEs of top repositories per category…");
  const r = await runReadmeAnalysis({ log });
  log(`README analysis ${r.status}: ${r.message} (${r.requests} API requests)`);
}
