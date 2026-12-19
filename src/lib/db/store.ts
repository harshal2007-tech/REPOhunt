import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { getDb, prepareCached, transaction } from "@/lib/db/client";
import { matchCategorySlugs } from "@/data/categories";
import type { Freshness, Repo, RepoDetails, RepoPage, RepoQuery, RepoWithMeta } from "@/lib/types";

/**
 * Data-access layer. All functions are async so the backing driver can be swapped
 * for Cloudflare D1 (which is async) without touching callers.
 */

type Row = Record<string, unknown>;

const DAY_MS = 86_400_000;
const READ_CACHE_TTL_MS = 30_000;
const FRESHNESS_CACHE_TTL_MS = 10_000;
const MAX_READ_CACHE_ENTRIES = 256;
const ASCII_PREFIX_RE = /^[a-z0-9][a-z0-9._-]*$/;

export const TRENDING_LABEL_MIN_WEEKLY_STARS = 25;

/*
 * Bounded per-connection LRU/TTL cache for hot read queries and catalogue aggregates.
 * Keyed by DatabaseSync via WeakMap so test DB swaps never see stale rows, capped at
 * MAX_READ_CACHE_ENTRIES so memory stays strictly bounded, and cleared on every write.
 */
type ReadCacheEntry = { at: number; expiresAt: number; value: unknown };
const readCache = new WeakMap<DatabaseSync, Map<string, ReadCacheEntry>>();

function cachedRead<T>(db: DatabaseSync, key: string, ttlMs: number, compute: () => T): T {
  let map = readCache.get(db);
  if (!map) {
    map = new Map();
    readCache.set(db, map);
  }
  const now = Date.now();
  const hit = map.get(key);
  if (hit) {
    if (now >= hit.at && now < hit.expiresAt) {
      // Promote to MRU tail in O(1).
      map.delete(key);
      map.set(key, hit);
      return hit.value as T;
    }
    map.delete(key);
  }
  const value = compute();
  if (map.size >= MAX_READ_CACHE_ENTRIES) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, { at: now, expiresAt: now + ttlMs, value });
  return value;
}

function invalidateReadCache(db: DatabaseSync) {
  readCache.delete(db);
}

export function utcDay(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

function searchText(r: Repo): string {
  return [r.fullName, r.description, r.topics.join(" "), r.language ?? ""].join(" ").toLowerCase();
}

function rowToRepo(row: Row): Repo {
  let topics: string[] = [];
  const rawTopics = row.topics;
  if (typeof rawTopics === "string" && rawTopics.length > 2) {
    try {
      const parsed = JSON.parse(rawTopics);
      if (Array.isArray(parsed)) topics = parsed.filter((t): t is string => typeof t === "string");
    } catch {
      topics = [];
    }
  }
  return {
    id: Number(row.id),
    nodeId: String(row.node_id ?? ""),
    owner: String(row.owner),
    name: String(row.name),
    fullName: String(row.full_name),
    htmlUrl: String(row.html_url),
    description: String(row.description ?? ""),
    homepage: (row.homepage as string | null) ?? null,
    stars: Number(row.stars),
    forks: Number(row.forks),
    openIssues: Number(row.open_issues),
    language: (row.language as string | null) ?? null,
    licenseSpdx: (row.license_spdx as string | null) ?? null,
    licenseName: (row.license_name as string | null) ?? null,
    topics,
    defaultBranch: String(row.default_branch),
    archived: Number(row.archived) === 1,
    isFork: Number(row.is_fork) === 1,
    visibility: String(row.visibility),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    pushedAt: String(row.pushed_at),
    ownerAvatar: (row.owner_avatar as string | null) ?? null,
    firstSeenAt: String(row.first_seen_at),
    lastFetchedAt: String(row.last_fetched_at),
    unavailable: Number(row.unavailable) === 1,
  };
}

// ───────────────────────── writes

const SQL_DELETE_STALE_FULL_NAME = "DELETE FROM repositories WHERE full_name = ? AND id <> ?";
const SQL_UPSERT_REPO = `INSERT INTO repositories (id, node_id, owner, name, full_name, html_url, description, homepage, stars, forks,
   open_issues, language, license_spdx, license_name, topics, default_branch, archived, is_fork, visibility,
   created_at, updated_at, pushed_at, owner_avatar, first_seen_at, last_fetched_at, unavailable, search_text)
 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?)
 ON CONFLICT(id) DO UPDATE SET
   node_id = CASE WHEN excluded.node_id <> '' THEN excluded.node_id ELSE repositories.node_id END,
   owner = excluded.owner, name = excluded.name, full_name = excluded.full_name, html_url = excluded.html_url,
   description = excluded.description, homepage = excluded.homepage, stars = excluded.stars, forks = excluded.forks,
   open_issues = excluded.open_issues, language = excluded.language, license_spdx = excluded.license_spdx,
   license_name = excluded.license_name, topics = excluded.topics, default_branch = excluded.default_branch,
   archived = excluded.archived, is_fork = excluded.is_fork, visibility = excluded.visibility,
   created_at = excluded.created_at, updated_at = excluded.updated_at, pushed_at = excluded.pushed_at,
   owner_avatar = excluded.owner_avatar, last_fetched_at = excluded.last_fetched_at, unavailable = 0,
   search_text = excluded.search_text`;
const SQL_UPSERT_SNAPSHOT = `INSERT INTO star_snapshots (repo_id, day, stars, forks, taken_at) VALUES (?,?,?,?,?)
 ON CONFLICT(repo_id, day) DO UPDATE SET stars = excluded.stars, forks = excluded.forks, taken_at = excluded.taken_at`;
const SQL_INSERT_CATEGORY = "INSERT OR IGNORE INTO repo_categories (repo_id, category, subcategory) VALUES (?,?,?)";

function upsertRepoSync(db: DatabaseSync, r: Repo) {
  // A repo that was deleted and re-created gets a new id under the same name; drop the stale row.
  prepareCached(db, SQL_DELETE_STALE_FULL_NAME).run(r.fullName, r.id);
  prepareCached(db, SQL_UPSERT_REPO).run(
    r.id, r.nodeId, r.owner, r.name, r.fullName, r.htmlUrl, r.description, r.homepage, r.stars, r.forks,
    r.openIssues, r.language, r.licenseSpdx, r.licenseName, JSON.stringify(r.topics), r.defaultBranch,
    r.archived ? 1 : 0, r.isFork ? 1 : 0, r.visibility, r.createdAt, r.updatedAt, r.pushedAt, r.ownerAvatar,
    r.firstSeenAt, r.lastFetchedAt, searchText(r),
  );
  const day = utcDay(new Date(r.lastFetchedAt));
  prepareCached(db, SQL_UPSERT_SNAPSHOT).run(r.id, day, r.stars, r.forks, r.lastFetchedAt);
}

/** Upserts repositories (deduplicated by GitHub id) and records a daily star snapshot for each. */
export async function upsertRepos(repos: Repo[], category?: { category: string; subcategory: string }): Promise<number> {
  const db = getDb();
  const unique = new Map<number, Repo>();
  for (const r of repos) unique.set(r.id, r);
  const insertCat = category ? prepareCached(db, SQL_INSERT_CATEGORY) : null;
  transaction(db, () => {
    for (const r of unique.values()) {
      upsertRepoSync(db, r);
      if (category && insertCat) {
        insertCat.run(r.id, category.category, category.subcategory);
      }
    }
  });
  invalidateReadCache(db);
  return unique.size;
}

export async function markUnavailable(ids: number[]): Promise<void> {
  if (!ids.length) return;
  const db = getDb();
  const stmt = prepareCached(db, "UPDATE repositories SET unavailable = 1 WHERE id = ?");
  transaction(db, () => {
    for (const id of ids) stmt.run(id);
  });
  invalidateReadCache(db);
}

const DELTA_SUBQUERY = `(
  SELECT latest.stars - base.stars FROM star_snapshots base
  WHERE base.repo_id = r.id AND base.day = (
    SELECT MAX(day) FROM star_snapshots WHERE repo_id = r.id AND day <= ? AND day >= ?
  )
)`;

const SQL_RECOMPUTE_TRENDS = `INSERT INTO repo_trends (repo_id, delta_day, delta_week, delta_month, computed_at)
 SELECT r.id, ${DELTA_SUBQUERY}, ${DELTA_SUBQUERY}, ${DELTA_SUBQUERY}, ?
 FROM repositories r
 JOIN star_snapshots latest ON latest.repo_id = r.id
   AND latest.day = (SELECT MAX(day) FROM star_snapshots WHERE repo_id = r.id AND day <= ? AND day >= ?)`;

/** Recomputes star growth for each repo from daily snapshots. Never estimates missing history. */
export async function recomputeTrends(now = new Date()): Promise<void> {
  const db = getDb();
  const today = utcDay(now);
  const cutoff = (days: number) => utcDay(new Date(now.getTime() - days * DAY_MS));
  // Each baseline must fall inside [window+tolerance, window] days ago so a stale
  // snapshot can never be passed off as e.g. "today's" growth.
  transaction(db, () => {
    db.exec("DELETE FROM repo_trends");
    prepareCached(db, SQL_RECOMPUTE_TRENDS).run(
      cutoff(1), cutoff(2),
      cutoff(7), cutoff(10),
      cutoff(30), cutoff(40),
      now.toISOString(),
      today, cutoff(2),
    );
  });
  invalidateReadCache(db);
}

/** Keeps daily snapshots for 400 days; older history is not needed for any trending window. */
export async function pruneSnapshots(now = new Date()): Promise<void> {
  const db = getDb();
  prepareCached(db, "DELETE FROM star_snapshots WHERE day < ?").run(utcDay(new Date(now.getTime() - 400 * DAY_MS)));
  invalidateReadCache(db);
}

const SQL_SAVE_DETAILS = `INSERT INTO repo_details (repo_id, readme_found, readme_url, install_heading, install_anchor, has_getting_started,
   readme_mentions, latest_release_tag, latest_release_url, latest_release_at, contributors_count, fetched_at, fetch_error)
 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
 ON CONFLICT(repo_id) DO UPDATE SET readme_found = excluded.readme_found, readme_url = excluded.readme_url,
   install_heading = excluded.install_heading, install_anchor = excluded.install_anchor,
   has_getting_started = excluded.has_getting_started, readme_mentions = excluded.readme_mentions,
   latest_release_tag = excluded.latest_release_tag, latest_release_url = excluded.latest_release_url,
   latest_release_at = excluded.latest_release_at, contributors_count = excluded.contributors_count,
   fetched_at = excluded.fetched_at, fetch_error = excluded.fetch_error`;

export async function saveRepoDetails(d: RepoDetails): Promise<void> {
  const db = getDb();
  prepareCached(db, SQL_SAVE_DETAILS).run(
    d.repoId, d.readmeFound ? 1 : 0, d.readmeUrl, d.installHeading, d.installAnchor, d.hasGettingStarted ? 1 : 0,
    JSON.stringify(d.readmeMentions), d.latestReleaseTag, d.latestReleaseUrl, d.latestReleaseAt, d.contributorsCount,
    d.fetchedAt, d.fetchError,
  );
  invalidateReadCache(db);
}

// ───────────────────────── refresh log + meta

export async function startRefresh(kind: string): Promise<number> {
  const db = getDb();
  // A run older than 2 hours that never finished is treated as crashed.
  prepareCached(db, "UPDATE refresh_log SET status = 'abandoned', finished_at = ? WHERE status = 'running' AND started_at < ?").run(
    new Date().toISOString(), new Date(Date.now() - 2 * 3600_000).toISOString(),
  );
  const running = prepareCached(db, "SELECT id FROM refresh_log WHERE status = 'running' LIMIT 1").get();
  if (running) throw new Error("Another refresh is already running.");
  const res = prepareCached(db, "INSERT INTO refresh_log (kind, started_at) VALUES (?, ?)").run(kind, new Date().toISOString());
  invalidateReadCache(db);
  return Number(res.lastInsertRowid);
}

export async function finishRefresh(id: number, status: "ok" | "partial" | "error", upserted: number, requests: number, message?: string) {
  const db = getDb();
  prepareCached(db, "UPDATE refresh_log SET finished_at = ?, status = ?, repos_upserted = ?, requests = ?, message = ? WHERE id = ?").run(
    new Date().toISOString(), status, upserted, requests, message ?? null, id,
  );
  invalidateReadCache(db);
}

function getMetaSync(db: DatabaseSync, key: string): string | null {
  const row = prepareCached(db, "SELECT value FROM meta WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export async function getMeta(key: string): Promise<string | null> {
  return getMetaSync(getDb(), key);
}

export async function setMeta(key: string, value: string): Promise<void> {
  const db = getDb();
  prepareCached(db, "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
  invalidateReadCache(db);
}

export async function lastRefreshOfKind(kind: string): Promise<string | null> {
  const row = prepareCached(
    getDb(),
    "SELECT finished_at FROM refresh_log WHERE kind = ? AND status IN ('ok','partial') ORDER BY id DESC LIMIT 1",
  ).get(kind) as { finished_at: string } | undefined;
  return row?.finished_at ?? null;
}

// ───────────────────────── reads

/** Evidence-based "beginner-friendly" rule. Requires a fetched README. */
const BEGINNER_SQL = `(
  d.readme_found = 1 AND (d.install_anchor IS NOT NULL OR d.has_getting_started = 1)
  AND r.license_spdx IS NOT NULL AND r.license_spdx <> 'NOASSERTION'
  AND r.archived = 0 AND r.description <> '' AND r.pushed_at >= ?
)`;

function beginnerCutoff(): string {
  return new Date(Date.now() - 365 * DAY_MS).toISOString();
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => "\\" + c);
}

function nextAsciiPrefix(s: string): string {
  return s.slice(0, -1) + String.fromCharCode(s.charCodeAt(s.length - 1) + 1);
}

const VIEW_TREND: Record<string, "delta_day" | "delta_week" | "delta_month"> = {
  "trending-day": "delta_day",
  "trending-week": "delta_week",
  "trending-month": "delta_month",
};
const TREND_COL = { day: "delta_day", week: "delta_week", month: "delta_month" } as const;

function snapshotDayCountSync(db: DatabaseSync): number {
  const row = prepareCached(db, "SELECT COUNT(DISTINCT day) AS n FROM star_snapshots").get() as Row;
  return Number(row.n);
}

function executeQueryRepos(
  db: DatabaseSync,
  query: RepoQuery,
  page: number,
  pageSize: number,
  terms: string[],
  trendCol: "delta_day" | "delta_week" | "delta_month" | null,
  ids: number[] | undefined,
): RepoPage {
  const countWhere: string[] = ["r.unavailable = 0"];
  const rowWhere: string[] = ["r.unavailable = 0"];
  const params: SQLInputValue[] = [];
  let notice: string | undefined;

  const pushBoth = (clause: string) => {
    countWhere.push(clause);
    rowWhere.push(clause);
  };

  if (ids?.length) {
    pushBoth(`r.id IN (${ids.map(() => "?").join(",")})`);
    params.push(...ids);
  }
  if (query.category) {
    const useCategoryInForRows = Boolean(
      query.subcategory || query.view === "rising" || terms.length > 0 || trendCol || query.beginnerOnly || page > 3,
    );
    if (query.subcategory) {
      const clause = "r.id IN (SELECT rc.repo_id FROM repo_categories rc WHERE rc.category = ? AND rc.subcategory = ?)";
      pushBoth(clause);
      params.push(query.category, query.subcategory);
    } else {
      countWhere.push("r.id IN (SELECT rc.repo_id FROM repo_categories rc WHERE rc.category = ?)");
      rowWhere.push(
        useCategoryInForRows
          ? "r.id IN (SELECT rc.repo_id FROM repo_categories rc WHERE rc.category = ?)"
          : "EXISTS (SELECT 1 FROM repo_categories rc WHERE rc.repo_id = r.id AND rc.category = ?)",
      );
      params.push(query.category);
    }
  }
  if (query.language) {
    pushBoth("r.language = ?");
    params.push(query.language);
  }
  if (query.license) {
    if (query.license === "none") pushBoth("(r.license_spdx IS NULL OR r.license_spdx = 'NOASSERTION')");
    else {
      pushBoth("r.license_spdx = ?");
      params.push(query.license);
    }
  }
  for (const term of terms) {
    const cats = matchCategorySlugs(term);
    const catClause = cats.length
      ? ` OR r.id IN (SELECT rc.repo_id FROM repo_categories rc WHERE rc.category IN (${cats.map(() => "?").join(",")}))`
      : "";
    pushBoth(`(r.search_text LIKE ? ESCAPE '\\'${catClause})`);
    params.push(`%${escapeLike(term)}%`, ...cats);
  }
  if (query.view === "rising") {
    pushBoth("r.created_at >= ?");
    params.push(new Date(Date.now() - 180 * DAY_MS).toISOString());
  }
  if (trendCol) pushBoth(`t.${trendCol} IS NOT NULL AND t.${trendCol} > 0`);

  const cutoff = beginnerCutoff();
  if (query.beginnerOnly) {
    pushBoth(BEGINNER_SQL);
    params.push(cutoff);
  }

  let order: string;
  const orderParams: SQLInputValue[] = [];
  if (trendCol) order = `t.${trendCol} DESC, r.stars DESC`;
  else if (query.view === "rising") order = "CAST(r.stars AS REAL) / MAX(1, julianday('now') - julianday(r.created_at)) DESC";
  else if (query.view === "recently-added") order = "r.created_at DESC";
  else if (query.view === "recently-updated") order = "r.pushed_at DESC";
  else if (query.view === "most-starred") order = "r.stars DESC";
  else {
    switch (query.sort) {
      case "updated": order = "r.pushed_at DESC"; break;
      case "created": order = "r.created_at DESC"; break;
      case "name": order = "lower(r.name) ASC, r.stars DESC"; break;
      case "stars": order = "r.stars DESC"; break;
      default:
        if (terms.length) {
          // Relevance: exact name match, then name prefix, then stars.
          order = "(lower(r.name) = ?) DESC, (lower(r.name) LIKE ? ESCAPE '\\') DESC, r.stars DESC";
          orderParams.push(terms.join("-"), `${escapeLike(terms[0]!)}%`);
        } else order = "r.stars DESC";
    }
  }

  const countFrom =
    "FROM repositories r" +
    (trendCol ? " INNER JOIN repo_trends t ON t.repo_id = r.id" : "") +
    (query.beginnerOnly ? " INNER JOIN repo_details d ON d.repo_id = r.id" : "");
  const rowFrom =
    "FROM repositories r" +
    (trendCol ? " INNER JOIN repo_trends t ON t.repo_id = r.id" : " LEFT JOIN repo_trends t ON t.repo_id = r.id") +
    (query.beginnerOnly ? " INNER JOIN repo_details d ON d.repo_id = r.id" : " LEFT JOIN repo_details d ON d.repo_id = r.id");

  const weekCol = trendCol ?? "delta_week";
  const beginnerExpr = query.beginnerOnly ? "1" : BEGINNER_SQL;
  const offset = (page - 1) * pageSize;
  // Avoid caching ad-hoc variable-length IN lists for ids lookups in the prepared-statement LRU.
  const prepare = ids?.length ? (sql: string) => db.prepare(sql) : (sql: string) => prepareCached(db, sql);

  const rowSql = `SELECT r.*, t.${weekCol} AS star_delta, t.delta_week AS delta_week, ${beginnerExpr} AS beginner
     ${rowFrom} WHERE ${rowWhere.join(" AND ")} ORDER BY ${order} LIMIT ? OFFSET ?`;

  let total: number;
  let rows: Row[];
  // When querying by a bounded set of unique IDs on page 1, the row query cannot
  // truncate matches, so a separate COUNT(*) query is redundant.
  if (ids?.length && page === 1 && ids.length <= pageSize) {
    rows = (query.beginnerOnly
      ? prepare(rowSql).all(...params, ...orderParams, pageSize, offset)
      : prepare(rowSql).all(cutoff, ...params, ...orderParams, pageSize, offset)) as Row[];
    total = rows.length;
  } else {
    const countSql = `SELECT COUNT(*) AS n ${countFrom} WHERE ${countWhere.join(" AND ")}`;
    total = Number((prepare(countSql).get(...params) as Row).n);
    if (total === 0 || offset >= total) {
      rows = [];
    } else {
      rows = (query.beginnerOnly
        ? prepare(rowSql).all(...params, ...orderParams, pageSize, offset)
        : prepare(rowSql).all(cutoff, ...params, ...orderParams, pageSize, offset)) as Row[];
    }
  }

  if (trendCol && total === 0 && !terms.length && !query.category) {
    const days = snapshotDayCountSync(db);
    notice =
      days < 2
        ? "Trending is calculated from star counts that RepoHunt records on each refresh. Not enough history has been collected yet."
        : "No repositories gained stars in this window based on the snapshots collected so far.";
  }

  const items = attachCategories(db, rows.map((row) => ({
    ...rowToRepo(row),
    categories: [],
    starDelta: row.star_delta === null || row.star_delta === undefined ? null : Number(row.star_delta),
    beginnerFriendly: Number(row.beginner) === 1,
    trending: row.delta_week !== null && row.delta_week !== undefined && Number(row.delta_week) >= TRENDING_LABEL_MIN_WEEKLY_STARS,
  })));
  return { items, total, page, pageSize, notice };
}

export async function queryRepos(query: RepoQuery): Promise<RepoPage> {
  const db = getDb();
  const pageSize = Math.min(Math.max(query.pageSize ?? 24, 1), 60);
  const page = Math.min(Math.max(query.page ?? 1, 1), 500);
  const terms = (query.q ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
  const trendCol = query.view && VIEW_TREND[query.view] ? VIEW_TREND[query.view]! : query.trend ? TREND_COL[query.trend] : null;
  const ids = query.ids?.length ? [...new Set(query.ids)] : undefined;

  // Skip the shared LRU cache for user-specific bookmark ID lists so they never evict hot catalogue pages.
  if (ids?.length) {
    return executeQueryRepos(db, query, page, pageSize, terms, trendCol, ids);
  }

  const cacheKey = `q:${page}:${pageSize}:${query.category ?? ""}:${query.subcategory ?? ""}:${query.language ?? ""}:${query.license ?? ""}:${query.sort ?? ""}:${query.trend ?? ""}:${query.view ?? ""}:${query.beginnerOnly ? 1 : 0}:${terms.join("\0")}`;
  return cachedRead(db, cacheKey, READ_CACHE_TTL_MS, () =>
    executeQueryRepos(db, query, page, pageSize, terms, trendCol, undefined),
  );
}

export interface QuickSearchRepo {
  id: number;
  owner: string;
  name: string;
  description: string;
  stars: number;
  language: string | null;
}

function rowToQuickSearch(row: Row): QuickSearchRepo {
  return {
    id: Number(row.id),
    owner: String(row.owner),
    name: String(row.name),
    description: String(row.description ?? ""),
    stars: Number(row.stars),
    language: (row.language as string | null) ?? null,
  };
}

const SQL_QUICK_SEARCH_PREFIX = `SELECT r.id, r.owner, r.name, r.description, r.stars, r.language
 FROM repositories r
 WHERE r.unavailable = 0 AND lower(r.name) >= ? AND lower(r.name) < ?
 ORDER BY (lower(r.name) = ?) DESC, r.stars DESC
 LIMIT ?`;

/** Lightweight typeahead search: single query with no COUNT(*), trend/detail joins, or category lookup. */
export async function quickSearchRepos(q: string, limit = 7): Promise<QuickSearchRepo[]> {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
  if (!terms.length) return [];
  const db = getDb();
  const capped = Math.min(Math.max(limit, 1), 60);
  const cacheKey = `quick:${capped}:${terms.join("\0")}`;

  return cachedRead(db, cacheKey, READ_CACHE_TTL_MS, () => {
    // Fast path: for single ASCII terms, name-prefix matches always outrank non-prefix
    // matches. When idx_repos_avail_name already yields `capped` hits, a full scan is skipped.
    if (terms.length === 1 && ASCII_PREFIX_RE.test(terms[0]!)) {
      const term = terms[0]!;
      const fastRows = prepareCached(db, SQL_QUICK_SEARCH_PREFIX).all(
        term, nextAsciiPrefix(term), term, capped,
      ) as Row[];
      if (fastRows.length === capped) return fastRows.map(rowToQuickSearch);
    }

    const where: string[] = ["r.unavailable = 0"];
    const params: SQLInputValue[] = [];
    for (const term of terms) {
      const cats = matchCategorySlugs(term);
      const catClause = cats.length
        ? ` OR r.id IN (SELECT rc.repo_id FROM repo_categories rc WHERE rc.category IN (${cats.map(() => "?").join(",")}))`
        : "";
      where.push(`(r.search_text LIKE ? ESCAPE '\\'${catClause})`);
      params.push(`%${escapeLike(term)}%`, ...cats);
    }
    const order = "(lower(r.name) = ?) DESC, (lower(r.name) LIKE ? ESCAPE '\\') DESC, r.stars DESC";
    const orderParams: SQLInputValue[] = [terms.join("-"), `${escapeLike(terms[0]!)}%`];
    const rows = prepareCached(
      db,
      `SELECT r.id, r.owner, r.name, r.description, r.stars, r.language
       FROM repositories r
       WHERE ${where.join(" AND ")}
       ORDER BY ${order}
       LIMIT ?`,
    ).all(...params, ...orderParams, capped) as Row[];
    return rows.map(rowToQuickSearch);
  });
}

const SQL_CATEGORIES_SINGLE = "SELECT repo_id, category, subcategory FROM repo_categories WHERE repo_id = ?";

function attachCategories(db: DatabaseSync, items: RepoWithMeta[]): RepoWithMeta[] {
  if (!items.length) return items;
  if (items.length === 1) {
    const item = items[0]!;
    const rows = prepareCached(db, SQL_CATEGORIES_SINGLE).all(item.id) as Row[];
    for (const row of rows) {
      item.categories.push({ category: String(row.category), subcategory: String(row.subcategory) });
    }
    return items;
  }
  const sql = `SELECT repo_id, category, subcategory FROM repo_categories WHERE repo_id IN (${items.map(() => "?").join(",")})`;
  const rows = prepareCached(db, sql).all(...items.map((i) => i.id)) as Row[];
  const map = new Map<number, RepoWithMeta>(items.map((i) => [i.id, i]));
  for (const row of rows) map.get(Number(row.repo_id))?.categories.push({ category: String(row.category), subcategory: String(row.subcategory) });
  return items;
}

const SQL_REPO_BY_FULL_NAME = `SELECT r.*, t.delta_week AS star_delta, t.delta_week AS delta_week, ${BEGINNER_SQL} AS beginner
 FROM repositories r LEFT JOIN repo_trends t ON t.repo_id = r.id LEFT JOIN repo_details d ON d.repo_id = r.id
 WHERE r.full_name = ?`;

export async function getRepoByFullName(fullName: string): Promise<RepoWithMeta | null> {
  const db = getDb();
  return cachedRead(db, `repo:${fullName.toLowerCase()}`, READ_CACHE_TTL_MS, () => {
    const row = prepareCached(db, SQL_REPO_BY_FULL_NAME).get(beginnerCutoff(), fullName) as Row | undefined;
    if (!row) return null;
    const [item] = attachCategories(db, [{
      ...rowToRepo(row),
      categories: [],
      starDelta: row.star_delta === null ? null : Number(row.star_delta),
      beginnerFriendly: Number(row.beginner) === 1,
      trending: row.delta_week !== null && Number(row.delta_week) >= TRENDING_LABEL_MIN_WEEKLY_STARS,
    }]);
    return item ?? null;
  });
}

export async function getTrendDeltas(repoId: number): Promise<{ day: number | null; week: number | null; month: number | null }> {
  const row = prepareCached(getDb(), "SELECT delta_day, delta_week, delta_month FROM repo_trends WHERE repo_id = ?").get(repoId) as Row | undefined;
  const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return { day: n(row?.delta_day), week: n(row?.delta_week), month: n(row?.delta_month) };
}

export async function getRepoDetails(repoId: number): Promise<RepoDetails | null> {
  const row = prepareCached(getDb(), "SELECT * FROM repo_details WHERE repo_id = ?").get(repoId) as Row | undefined;
  if (!row) return null;
  let mentions: string[] = [];
  try {
    const parsed = JSON.parse(String(row.readme_mentions));
    if (Array.isArray(parsed)) mentions = parsed.filter((m): m is string => typeof m === "string");
  } catch {
    mentions = [];
  }
  return {
    repoId,
    readmeFound: Number(row.readme_found) === 1,
    readmeUrl: (row.readme_url as string | null) ?? null,
    installHeading: (row.install_heading as string | null) ?? null,
    installAnchor: (row.install_anchor as string | null) ?? null,
    hasGettingStarted: Number(row.has_getting_started) === 1,
    readmeMentions: mentions,
    latestReleaseTag: (row.latest_release_tag as string | null) ?? null,
    latestReleaseUrl: (row.latest_release_url as string | null) ?? null,
    latestReleaseAt: (row.latest_release_at as string | null) ?? null,
    contributorsCount: row.contributors_count === null ? null : Number(row.contributors_count),
    fetchedAt: String(row.fetched_at),
    fetchError: (row.fetch_error as string | null) ?? null,
  };
}

function foldLicenses(rows: { value: string | null; count: number }[]): { value: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const key = !row.value || row.value === "NOASSERTION" ? "none" : row.value;
    counts.set(key, (counts.get(key) ?? 0) + Number(row.count));
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    .slice(0, 30);
}

const SQL_GLOBAL_LANG_FACETS =
  "SELECT r.language AS value, COUNT(*) AS count FROM repositories r WHERE r.unavailable = 0 AND r.language IS NOT NULL GROUP BY r.language ORDER BY count DESC LIMIT 40";
const SQL_GLOBAL_LIC_FACETS =
  "SELECT r.license_spdx AS value, COUNT(*) AS count FROM repositories r WHERE r.unavailable = 0 GROUP BY r.license_spdx";
const SQL_CATEGORY_FACETS =
  "SELECT r.language, r.license_spdx FROM repositories r WHERE r.unavailable = 0 AND r.id IN (SELECT rc.repo_id FROM repo_categories rc WHERE rc.category = ?)";

export async function facetCounts(category?: string): Promise<{ languages: { value: string; count: number }[]; licenses: { value: string; count: number }[] }> {
  const db = getDb();
  return cachedRead(db, `facetCounts:${category ?? ""}`, READ_CACHE_TTL_MS, () => {
    if (!category) {
      const languages = prepareCached(db, SQL_GLOBAL_LANG_FACETS).all() as { value: string; count: number }[];
      const rawLicenses = prepareCached(db, SQL_GLOBAL_LIC_FACETS).all() as { value: string | null; count: number }[];
      return { languages, licenses: foldLicenses(rawLicenses) };
    }
    // Single pass over the category's repositories computes both facets without temp B-trees.
    const rows = prepareCached(db, SQL_CATEGORY_FACETS).all(category) as { language: string | null; license_spdx: string | null }[];
    const langMap = new Map<string, number>();
    const licMap = new Map<string, number>();
    for (const row of rows) {
      if (row.language) langMap.set(row.language, (langMap.get(row.language) ?? 0) + 1);
      const lic = !row.license_spdx || row.license_spdx === "NOASSERTION" ? "none" : row.license_spdx;
      licMap.set(lic, (licMap.get(lic) ?? 0) + 1);
    }
    const languages = [...langMap.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
      .slice(0, 40);
    const licenses = [...licMap.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
      .slice(0, 30);
    return { languages, licenses };
  });
}

const SQL_CATEGORY_COUNTS = `SELECT rc.category, COUNT(DISTINCT rc.repo_id) AS n
 FROM repo_categories rc
 WHERE rc.repo_id NOT IN (SELECT id FROM repositories WHERE unavailable = 1)
 GROUP BY rc.category`;

export async function categoryCounts(): Promise<Record<string, number>> {
  const db = getDb();
  return cachedRead(db, "categoryCounts", READ_CACHE_TTL_MS, () => {
    const rows = prepareCached(db, SQL_CATEGORY_COUNTS).all() as Row[];
    return Object.fromEntries(rows.map((r) => [String(r.category), Number(r.n)]));
  });
}

/** Dashboard beginner picks: cached for 30s and automatically invalidated on writes. */
export async function beginnerPicks(pageSize = 6): Promise<RepoPage> {
  return queryRepos({ sort: "stars", beginnerOnly: true, pageSize });
}

export interface CatalogStats {
  repos: number;
  stars: number;
  languages: number;
  licensed: number;
}

const SQL_CATALOG_STATS = `SELECT COUNT(*) AS repos, COALESCE(SUM(stars), 0) AS stars, COUNT(DISTINCT language) AS languages,
        SUM(CASE WHEN license_spdx IS NOT NULL AND license_spdx <> 'NOASSERTION' THEN 1 ELSE 0 END) AS licensed
 FROM repositories WHERE unavailable = 0`;

/** Aggregate numbers for the dashboard hero, computed from collected data only. */
export async function catalogStats(): Promise<CatalogStats> {
  const db = getDb();
  return cachedRead(db, "catalogStats", READ_CACHE_TTL_MS, () => {
    const row = prepareCached(db, SQL_CATALOG_STATS).get() as Row;
    return { repos: Number(row.repos), stars: Number(row.stars), languages: Number(row.languages), licensed: Number(row.licensed ?? 0) };
  });
}

const SQL_SUBCATEGORY_COUNTS = `SELECT rc.subcategory, COUNT(*) AS n
 FROM repo_categories rc
 WHERE rc.category = ?
   AND rc.repo_id NOT IN (SELECT id FROM repositories WHERE unavailable = 1)
 GROUP BY rc.subcategory`;

export async function subcategoryCounts(category: string): Promise<Record<string, number>> {
  const db = getDb();
  return cachedRead(db, `subcategoryCounts:${category}`, READ_CACHE_TTL_MS, () => {
    const rows = prepareCached(db, SQL_SUBCATEGORY_COUNTS).all(category) as Row[];
    return Object.fromEntries(rows.map((r) => [String(r.subcategory), Number(r.n)]));
  });
}

const SQL_LAST_REFRESH =
  "SELECT finished_at, status FROM refresh_log WHERE finished_at IS NOT NULL AND status IN ('ok','partial') ORDER BY id DESC LIMIT 1";
const SQL_AVAIL_REPO_COUNT = "SELECT COUNT(*) AS n FROM repositories WHERE unavailable = 0";
const SQL_SNAPSHOT_STATS = "SELECT COUNT(DISTINCT day) AS n, MIN(day) AS first FROM star_snapshots";

export async function getFreshness(): Promise<Freshness> {
  const db = getDb();
  const cached = cachedRead(db, "freshness", FRESHNESS_CACHE_TTL_MS, () => {
    const last = prepareCached(db, SQL_LAST_REFRESH).get() as Row | undefined;
    const repoCount = Number((prepareCached(db, SQL_AVAIL_REPO_COUNT).get() as Row).n);
    const snap = prepareCached(db, SQL_SNAPSHOT_STATS).get() as Row;
    const rl = getMetaSync(db, "rate_limited_until");
    return {
      lastRefreshAt: (last?.finished_at as string | undefined) ?? null,
      lastRefreshStatus: (last?.status as string | undefined) ?? null,
      repoCount,
      snapshotDays: Number(snap.n),
      firstSnapshotDay: (snap.first as string | null) ?? null,
      rateLimitedUntil: rl && Date.parse(rl) > Date.now() ? rl : null,
    };
  });
  if (cached.rateLimitedUntil && Date.parse(cached.rateLimitedUntil) <= Date.now()) {
    return { ...cached, rateLimitedUntil: null };
  }
  return cached;
}

/** Ids + node ids of stored repos, oldest-fetched first (for batched refresh). */
export async function reposForRefresh(limit = 10_000): Promise<{ id: number; nodeId: string; fullName: string }[]> {
  const rows = prepareCached(
    getDb(),
    "SELECT id, node_id, full_name FROM repositories WHERE unavailable = 0 ORDER BY last_fetched_at ASC LIMIT ?",
  ).all(limit) as Row[];
  return rows.map((r) => ({ id: Number(r.id), nodeId: String(r.node_id), fullName: String(r.full_name) }));
}

const SQL_REPOS_NEEDING_DETAILS = `SELECT DISTINCT r.id, r.owner, r.name, r.default_branch FROM (
   SELECT rc.repo_id, ROW_NUMBER() OVER (PARTITION BY rc.category ORDER BY r2.stars DESC) AS rn
   FROM repo_categories rc JOIN repositories r2 ON r2.id = rc.repo_id WHERE r2.unavailable = 0
 ) ranked
 JOIN repositories r ON r.id = ranked.repo_id
 LEFT JOIN repo_details d ON d.repo_id = r.id
 WHERE ranked.rn <= ? AND (d.repo_id IS NULL OR d.fetched_at < ?)`;

/** Top repos per category that do not yet have README details (for beginner analysis). */
export async function reposNeedingDetails(perCategory: number, maxAgeDays = 14): Promise<{ id: number; owner: string; name: string; defaultBranch: string }[]> {
  const cutoff = new Date(Date.now() - maxAgeDays * DAY_MS).toISOString();
  const rows = prepareCached(getDb(), SQL_REPOS_NEEDING_DETAILS).all(perCategory, cutoff) as Row[];
  return rows.map((r) => ({ id: Number(r.id), owner: String(r.owner), name: String(r.name), defaultBranch: String(r.default_branch) }));
}
