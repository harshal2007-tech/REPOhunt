import { getCategory, getSubcategory } from "@/data/categories";
import { sanitizeQuery } from "@/lib/security/text";
import type { RepoQuery, SortKey, TrendWindow } from "@/lib/types";

/**
 * Converts untrusted URL parameters into a validated RepoQuery. Unknown values are dropped,
 * never passed to SQL. (All SQL uses bound parameters as a second layer.)
 */

type Params = Record<string, string | string[] | undefined> | URLSearchParams;
type ViewKey = NonNullable<RepoQuery["view"]>;

const SORT_SET = new Set<string>(["stars", "updated", "name", "created", "trending"]);
const TREND_SET = new Set<string>(["day", "week", "month"]);
const VIEW_SET = new Set<string>([
  "trending-day",
  "trending-week",
  "trending-month",
  "most-starred",
  "recently-added",
  "recently-updated",
  "rising",
]);

const LANGUAGE_RE = /^[\w#+.\- ]{1,60}$/;
const LICENSE_RE = /^[A-Za-z0-9.\-+]{1,64}$/;
const POSITIVE_INT_RE = /^\d{1,16}$/;
const MAX_IDS = 100;

function get(p: Params, key: string): string | undefined {
  const v = p instanceof URLSearchParams ? p.get(key) ?? undefined : p[key];
  const s = Array.isArray(v) ? v[0] : v;
  return typeof s === "string" && s.length > 0 ? s : undefined;
}

function parseBoundedInt(raw: string | undefined, fallback: number, max: number): number {
  if (!raw) return fallback;
  // Strict positive integer only: reject junk suffixes ("5abc") and signs.
  const trimmed = raw.trim();
  if (!/^\d{1,16}$/.test(trimmed)) return fallback;
  const n = Number(trimmed);
  if (!Number.isSafeInteger(n) || n <= 0) return fallback;
  return n > max ? max : n;
}

/** Single-pass bounded ID list parser: avoids unbounded split(), deduplicates, enforces safe positive integers. */
function parseIds(raw: string | undefined): number[] | undefined {
  if (!raw) return undefined;
  const out: number[] = [];
  const seen = new Set<number>();
  let start = 0;
  let tokens = 0;
  const len = raw.length;
  while (start < len && tokens < MAX_IDS) {
    const comma = raw.indexOf(",", start);
    const end = comma === -1 ? len : comma;
    tokens++;
    const token = raw.slice(start, end).trim();
    if (POSITIVE_INT_RE.test(token)) {
      const n = Number(token);
      if (Number.isSafeInteger(n) && n > 0 && !seen.has(n)) {
        seen.add(n);
        out.push(n);
      }
    }
    if (comma === -1) break;
    start = comma + 1;
  }
  return out.length ? out : undefined;
}

export function parseRepoQuery(p: Params, defaults: Partial<RepoQuery> = {}): RepoQuery {
  const qRaw = get(p, "q");
  const q = qRaw ? sanitizeQuery(qRaw) : "";
  const categoryRaw = get(p, "category") ?? defaults.category;
  const category = categoryRaw && getCategory(categoryRaw) ? categoryRaw : undefined;
  const subRaw = category ? get(p, "sub") : undefined;
  const subcategory = category && subRaw && getSubcategory(category, subRaw) ? subRaw : undefined;
  const languageRaw = get(p, "language")?.trim();
  const licenseRaw = get(p, "license")?.trim();
  const sortRaw = get(p, "sort");
  const trendRaw = get(p, "trend");
  const viewRaw = get(p, "view");
  const defaultPageSize = defaults.pageSize && defaults.pageSize > 0 ? Math.min(defaults.pageSize, 60) : 24;

  const validSort = sortRaw && SORT_SET.has(sortRaw) ? (sortRaw as SortKey) : undefined;

  return {
    q: q || undefined,
    category,
    subcategory,
    language: languageRaw && LANGUAGE_RE.test(languageRaw) ? languageRaw : undefined,
    license: licenseRaw && LICENSE_RE.test(licenseRaw) ? licenseRaw : undefined,
    sort: validSort ? (validSort === "trending" ? undefined : validSort) : defaults.sort,
    trend: validSort === "trending" ? "week" : trendRaw && TREND_SET.has(trendRaw) ? (trendRaw as TrendWindow) : undefined,
    view: viewRaw && VIEW_SET.has(viewRaw) ? (viewRaw as ViewKey) : defaults.view,
    page: parseBoundedInt(get(p, "page"), 1, 500),
    pageSize: parseBoundedInt(get(p, "pageSize"), defaultPageSize, 60),
    ids: parseIds(get(p, "ids")),
    beginnerOnly: get(p, "beginner") === "1" || undefined,
  };
}

/** Serialises the user-facing filters back to URL params (for pagination links). */
export function queryToParams(q: RepoQuery): Record<string, string | undefined> {
  return {
    q: q.q,
    category: q.category,
    sub: q.subcategory,
    language: q.language,
    license: q.license,
    sort: q.trend === "week" && !q.sort ? "trending" : q.sort,
    trend: q.trend && q.trend !== "week" ? q.trend : undefined,
    view: q.view,
    pageSize: q.pageSize && q.pageSize !== 24 ? String(q.pageSize) : undefined,
    ids: q.ids?.length ? q.ids.join(",") : undefined,
    beginner: q.beginnerOnly ? "1" : undefined,
  };
}
