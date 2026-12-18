import { hasToken } from "@/lib/github/client";
import { runDiscovery, runReadmeAnalysis, runRefresh } from "@/lib/github/jobs";
import { getMeta, lastRefreshOfKind } from "@/lib/db/store";

/**
 * In-process refresh scheduler, started once when the local server boots.
 * - Light refresh (GraphQL batches + star snapshots) every REFRESH_INTERVAL_HOURS (default 6).
 * - Discovery sweep (finds new repositories) every DISCOVERY_INTERVAL_HOURS (default 24).
 * Requires GITHUB_TOKEN; set either interval to 0 to disable it.
 */

const g = globalThis as unknown as { __repohuntScheduler?: boolean; __repohuntJobRunning?: boolean };

function hours(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

const due = async (kind: string, intervalH: number) => {
  if (intervalH === 0) return false;
  const last = await lastRefreshOfKind(kind);
  return !last || Date.now() - Date.parse(last) >= intervalH * 3600_000;
};

async function tick() {
  if (g.__repohuntJobRunning || !hasToken()) return;
  const limited = await getMeta("rate_limited_until");
  if (limited && Date.parse(limited) > Date.now()) return;
  g.__repohuntJobRunning = true;
  const log = (m: string) => console.log(`[repohunt] ${m}`);
  try {
    if (await due("discovery", hours("DISCOVERY_INTERVAL_HOURS", 24))) {
      log("Starting scheduled discovery sweep…");
      log((await runDiscovery()).message);
      log((await runReadmeAnalysis()).message);
    } else if (await due("refresh", hours("REFRESH_INTERVAL_HOURS", 6))) {
      log("Starting scheduled refresh…");
      log((await runRefresh()).message);
    }
  } catch (e) {
    log(`Scheduled job skipped: ${(e as Error).message}`);
  } finally {
    g.__repohuntJobRunning = false;
  }
}

export function startScheduler() {
  if (g.__repohuntScheduler) return;
  g.__repohuntScheduler = true;
  if (!hasToken()) {
    console.log("[repohunt] No GITHUB_TOKEN set — background refresh disabled. Cached data will be served.");
    return;
  }
  setTimeout(() => void tick(), 60_000).unref?.();
  setInterval(() => void tick(), 15 * 60_000).unref?.();
}
