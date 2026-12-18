import { CATEGORIES } from "@/data/categories";
import { hasToken, RateLimitError, refreshByNodeIds, requestCount, searchRepositories } from "@/lib/github/client";
import { ensureRepoDetails } from "@/lib/github/details";
import {
  finishRefresh, getMeta, markUnavailable, pruneSnapshots, recomputeTrends, reposForRefresh, reposNeedingDetails,
  setMeta, startRefresh, upsertRepos,
} from "@/lib/db/store";

/**
 * Data collection jobs. None of these scrape GitHub; they use the official search,
 * repository and GraphQL APIs, deduplicate by GitHub id, and stop cleanly on rate limits.
 */

type Log = (msg: string) => void;
const DAY_MS = 86_400_000;
const isoDay = (msAgo: number) => new Date(Date.now() - msAgo).toISOString().slice(0, 10);

/** Builds the final GitHub search string for a catalogue query. Dates are relative to "now". */
export function buildSearchQuery(base: string, opts: { minStars: number; activeWithinDays: number }): string {
  // Queries that target named repositories should not be filtered by stars or activity.
  if (/\brepo:/.test(base)) return `${base} fork:false`;
  return `${base} fork:false archived:false stars:>=${opts.minStars} pushed:>=${isoDay(opts.activeWithinDays * DAY_MS)}`;
}

export interface JobResult {
  status: "ok" | "partial" | "error";
  upserted: number;
  requests: number;
  message: string;
}

async function rateLimited(e: unknown, log: Log): Promise<string | null> {
  if (!(e instanceof RateLimitError)) return null;
  await setMeta("rate_limited_until", e.resetAt.toISOString());
  log(`Rate limited until ${e.resetAt.toISOString()} — stopping and keeping cached data.`);
  return e.message;
}

/**
 * Discovery sweep: every subcategory query, plus a "newly created" query per category so new
 * repositories surface over time.
 */
export async function runDiscovery(opts: { log?: Log; pages?: number; only?: string[] } = {}): Promise<JobResult> {
  const log = opts.log ?? (() => {});
  const pages = Math.min(Math.max(opts.pages ?? 1, 1), 5);
  const runId = await startRefresh("discovery");
  const before = requestCount();
  const seen = new Set<number>();
  let failures = 0;
  try {
    for (const cat of CATEGORIES) {
      if (opts.only && !opts.only.includes(cat.slug)) continue;
      const minStars = cat.minStars ?? 100;
      for (const sub of cat.subcategories) {
        for (const base of sub.queries) {
          const q = buildSearchQuery(base, { minStars, activeWithinDays: 540 });
          for (let page = 1; page <= pages; page++) {
            try {
              const res = await searchRepositories(q, { page });
              res.repos.forEach((r) => seen.add(r.id));
              await upsertRepos(res.repos, { category: cat.slug, subcategory: sub.slug });
              log(`${cat.slug}/${sub.slug} p${page}: ${res.repos.length} repos  [${q}]`);
              if (res.repos.length < 100 || page * 100 >= res.totalCount) break;
            } catch (e) {
              const rl = await rateLimited(e, log);
              if (rl) throw e;
              failures++;
              log(`! ${cat.slug}/${sub.slug}: ${(e as Error).message}`);
              break;
            }
          }
        }
      }
      // Newly created repositories in this category (last 120 days), so fresh projects appear.
      const first = cat.subcategories.flatMap((s) => s.queries).find((q) => !/\brepo:/.test(q));
      if (first) {
        const q = `${first} fork:false archived:false stars:>=10 created:>=${isoDay(120 * DAY_MS)}`;
        try {
          const res = await searchRepositories(q, { perPage: 50 });
          res.repos.forEach((r) => seen.add(r.id));
          const subSlug = cat.subcategories.find((s) => s.queries.includes(first))?.slug ?? "";
          await upsertRepos(res.repos, { category: cat.slug, subcategory: subSlug });
          log(`${cat.slug} (new): ${res.repos.length} repos`);
        } catch (e) {
          if (await rateLimited(e, log)) throw e;
          failures++;
        }
      }
    }
    await recomputeTrends();
    await pruneSnapshots();
    const result: JobResult = {
      status: failures ? "partial" : "ok",
      upserted: seen.size,
      requests: requestCount() - before,
      message: `${seen.size} unique repositories collected${failures ? `, ${failures} queries failed` : ""}.`,
    };
    await finishRefresh(runId, result.status, result.upserted, result.requests, result.message);
    return result;
  } catch (e) {
    await recomputeTrends().catch(() => {});
    const partial = e instanceof RateLimitError;
    const result: JobResult = {
      status: partial ? "partial" : "error",
      upserted: seen.size,
      requests: requestCount() - before,
      message: (e as Error).message,
    };
    await finishRefresh(runId, result.status, result.upserted, result.requests, result.message);
    return result;
  }
}

/** Light refresh: re-reads every stored repository in GraphQL batches of 100 and records snapshots. */
export async function runRefresh(opts: { log?: Log } = {}): Promise<JobResult> {
  const log = opts.log ?? (() => {});
  if (!hasToken()) {
    return { status: "error", upserted: 0, requests: 0, message: "Refresh needs GITHUB_TOKEN in .env.local (GitHub GraphQL requires authentication). Run `npm run collect` instead." };
  }
  const runId = await startRefresh("refresh");
  const before = requestCount();
  let upserted = 0;
  try {
    const repos = await reposForRefresh();
    const withNode = repos.filter((r) => r.nodeId);
    const byNode = new Map(withNode.map((r) => [r.nodeId, r.id]));
    for (let i = 0; i < withNode.length; i += 100) {
      const batch = withNode.slice(i, i + 100).map((r) => r.nodeId);
      const { repos: fresh, missing } = await refreshByNodeIds(batch);
      await upsertRepos(fresh);
      if (missing.length) await markUnavailable(missing.map((n) => byNode.get(n)!).filter(Boolean));
      upserted += fresh.length;
      log(`refreshed ${Math.min(i + 100, withNode.length)}/${withNode.length} (${missing.length} unavailable)`);
    }
    await recomputeTrends();
    await pruneSnapshots();
    const result: JobResult = { status: "ok", upserted, requests: requestCount() - before, message: `${upserted} repositories refreshed.` };
    await finishRefresh(runId, result.status, upserted, result.requests, result.message);
    return result;
  } catch (e) {
    await rateLimited(e, log);
    await recomputeTrends().catch(() => {});
    const result: JobResult = {
      status: e instanceof RateLimitError ? "partial" : "error",
      upserted,
      requests: requestCount() - before,
      message: (e as Error).message,
    };
    await finishRefresh(runId, result.status, upserted, result.requests, result.message);
    return result;
  }
}

/** Fetches README facts for the top repositories of each category (powers beginner-friendly labels). */
export async function runReadmeAnalysis(opts: { log?: Log; perCategory?: number } = {}): Promise<JobResult> {
  const log = opts.log ?? (() => {});
  const runId = await startRefresh("readmes");
  const before = requestCount();
  const targets = await reposNeedingDetails(opts.perCategory ?? 24);
  let done = 0;
  try {
    for (let i = 0; i < targets.length; i += 4) {
      const batch = targets.slice(i, i + 4);
      await Promise.all(batch.map((t) => ensureRepoDetails(t, { force: true })));
      done += batch.length;
      if (done % 40 === 0 || done === targets.length) log(`README analysis ${done}/${targets.length}`);
      const limitedUntil = await getMeta("rate_limited_until");
      if (limitedUntil && Date.parse(limitedUntil) > Date.now()) throw new RateLimitError(new Date(limitedUntil), "primary");
    }
    const result: JobResult = { status: "ok", upserted: done, requests: requestCount() - before, message: `${done} READMEs analysed.` };
    await finishRefresh(runId, "ok", done, result.requests, result.message);
    return result;
  } catch (e) {
    const result: JobResult = { status: "partial", upserted: done, requests: requestCount() - before, message: (e as Error).message };
    await finishRefresh(runId, "partial", done, result.requests, result.message);
    return result;
  }
}
