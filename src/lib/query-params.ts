import { getCategory, getSubcategory } from "@/data/categories";
import { sanitizeQuery } from "@/lib/security/text";
import type { RepoQuery, SortKey, TrendWindow } from "@/lib/types";

/**
 * Converts untrusted URL parameters into a validated RepoQuery. Unknown values are dropped,
 * never passed to SQL. (All SQL uses bound parameters as a second layer.)
 */

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

const SORTS: SortKey[] = ["stars", "updated", "name", "created", "trending"];
const TRENDS: TrendWindow[] = ["day", "week", "month"];
const VIEWS = ["trending-day", "trending-week", "trending-month", "most-starred", "recently-added", "recently-updated", "rising"] as const;

function get(p: Params, key: string): string | undefined {
  const v = p instanceof URLSearchParams ? p.get(key) ?? undefined : p[key];
  const s = Array.isArray(v) ? v[0] : v;
  return typeof s === "string" ? s : undefined;
}

export function parseRepoQuery(p: Params, defaults: Partial<RepoQuery> = {}): RepoQuery {
  const q = sanitizeQuery(get(p, "q") ?? "");
  const categoryRaw = get(p, "category") ?? defaults.category;
  const category = categoryRaw && getCategory(categoryRaw) ? categoryRaw : undefined;
  const subRaw = get(p, "sub");
  const subcategory = category && subRaw && getSubcategory(category, subRaw) ? subRaw : undefined;
  const language = get(p, "language");
  const license = get(p, "license");
  const sort = get(p, "sort") as SortKey | undefined;
  const trend = get(p, "trend") as TrendWindow | undefined;
  const view = get(p, "view") as RepoQuery["view"];
  const page = Number.parseInt(get(p, "page") ?? "1", 10);
  const pageSize = Number.parseInt(get(p, "pageSize") ?? String(defaults.pageSize ?? 24), 10);
  const idsRaw = get(p, "ids");
  const ids = idsRaw
    ? idsRaw.split(",").slice(0, 100).map((s) => Number(s)).filter((n) => Number.isInteger(n) && n > 0)
    : undefined;

  return {
    q: q || undefined,
    category,
    subcategory,
    language: language && /^[\w#+.\- ]{1,60}$/.test(language) ? language : undefined,
    license: license && /^[A-Za-z0-9.\-+]{1,64}$/.test(license) ? license : undefined,
    sort: sort && SORTS.includes(sort) ? (sort === "trending" ? undefined : sort) : defaults.sort,
    trend: sort === "trending" ? "week" : trend && TRENDS.includes(trend) ? trend : undefined,
    view: view && (VIEWS as readonly string[]).includes(view) ? view : defaults.view,
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 500) : 1,
    pageSize: Number.isFinite(pageSize) && pageSize > 0 ? Math.min(pageSize, 60) : 24,
    ids: ids?.length ? ids : undefined,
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
    beginner: q.beginnerOnly ? "1" : undefined,
  };
}
