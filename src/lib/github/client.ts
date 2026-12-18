import { parseGraphqlRepo, parseRestRepo } from "@/lib/github/validate";
import type { Repo } from "@/lib/types";

/**
 * Minimal GitHub API client (official REST v3 + GraphQL v4).
 * - The token is read from the server environment only and never leaves this process.
 * - Primary and secondary rate limits are detected; callers receive RateLimitError with the reset time.
 * - Search requests are throttled below GitHub's per-minute search limit.
 */

const API = "https://api.github.com";
const USER_AGENT = "RepoHunt-local (+https://github.com)";

export class RateLimitError extends Error {
  constructor(public resetAt: Date, public kind: "primary" | "secondary") {
    super(`GitHub rate limit reached (${kind}). Resets at ${resetAt.toISOString()}.`);
    this.name = "RateLimitError";
  }
}

export class GitHubHttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "GitHubHttpError";
  }
}

export function hasToken(): boolean {
  return typeof process.env.GITHUB_TOKEN === "string" && process.env.GITHUB_TOKEN.trim().length > 0;
}

const stats = { requests: 0 };
export function requestCount() {
  return stats.requests;
}

let lastSearchAt = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function throttleSearch() {
  // 30 searches/min authenticated, 10/min anonymous — stay safely below both.
  const gap = hasToken() ? 2_200 : 6_500;
  const wait = lastSearchAt + gap - Date.now();
  if (wait > 0) await sleep(wait);
  lastSearchAt = Date.now();
}

function headers(accept = "application/vnd.github+json"): Record<string, string> {
  const h: Record<string, string> = {
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": USER_AGENT,
  };
  if (hasToken()) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN!.trim()}`;
  return h;
}

function checkRateLimit(res: Response) {
  if (res.status !== 403 && res.status !== 429) return;
  const retryAfter = res.headers.get("retry-after");
  if (retryAfter && /^\d+$/.test(retryAfter)) {
    throw new RateLimitError(new Date(Date.now() + Number(retryAfter) * 1000), "secondary");
  }
  if (res.headers.get("x-ratelimit-remaining") === "0") {
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    throw new RateLimitError(new Date(Number.isFinite(reset) && reset > 0 ? reset * 1000 : Date.now() + 60_000), "primary");
  }
  if (res.status === 429) throw new RateLimitError(new Date(Date.now() + 60_000), "secondary");
}

async function request(path: string, init: RequestInit & { accept?: string } = {}): Promise<Response> {
  if (!path.startsWith("/")) throw new Error("Invalid API path");
  stats.requests++;
  const res = await fetch(API + path, {
    ...init,
    headers: { ...headers(init.accept), ...(init.headers as Record<string, string> | undefined) },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
    redirect: "follow",
  });
  checkRateLimit(res);
  return res;
}

async function json(res: Response): Promise<unknown> {
  const text = await res.text();
  if (text.length > 5_000_000) throw new GitHubHttpError(res.status, "Response too large");
  try {
    return JSON.parse(text);
  } catch {
    throw new GitHubHttpError(res.status, "Malformed JSON from GitHub");
  }
}

export interface SearchResult {
  repos: Repo[];
  totalCount: number;
  incomplete: boolean;
  skipped: number;
}

/** GET /search/repositories — returns validated repositories only. */
export async function searchRepositories(q: string, opts: { sort?: "stars" | "updated"; page?: number; perPage?: number } = {}): Promise<SearchResult> {
  await throttleSearch();
  const params = new URLSearchParams({
    q,
    sort: opts.sort ?? "stars",
    order: "desc",
    per_page: String(Math.min(opts.perPage ?? 100, 100)),
    page: String(Math.min(opts.page ?? 1, 10)),
  });
  const res = await request(`/search/repositories?${params}`);
  if (res.status === 422) return { repos: [], totalCount: 0, incomplete: false, skipped: 0 }; // invalid/unknown qualifier
  if (!res.ok) throw new GitHubHttpError(res.status, `Search failed (${res.status})`);
  const body = (await json(res)) as { items?: unknown; total_count?: unknown; incomplete_results?: unknown };
  const items = Array.isArray(body.items) ? body.items : [];
  const now = new Date().toISOString();
  const repos: Repo[] = [];
  let skipped = 0;
  for (const item of items) {
    const repo = parseRestRepo(item, now);
    if (repo && repo.visibility === "public") repos.push(repo);
    else skipped++;
  }
  return {
    repos,
    totalCount: typeof body.total_count === "number" ? body.total_count : repos.length,
    incomplete: body.incomplete_results === true,
    skipped,
  };
}

/** GET /repos/{owner}/{repo}. Returns null when the repository does not exist or is not public. */
export async function getRepository(owner: string, name: string): Promise<Repo | null> {
  const res = await request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`);
  if (res.status === 404 || res.status === 451) return null;
  if (!res.ok) throw new GitHubHttpError(res.status, `Repository lookup failed (${res.status})`);
  const repo = parseRestRepo(await json(res));
  return repo && repo.visibility === "public" ? repo : null;
}

const GRAPHQL_REFRESH = `query($ids: [ID!]!) {
  rateLimit { remaining resetAt }
  nodes(ids: $ids) {
    ... on Repository {
      id databaseId name description homepageUrl createdAt updatedAt pushedAt isArchived isFork visibility forkCount
      stargazerCount
      owner { login avatarUrl }
      primaryLanguage { name }
      licenseInfo { spdxId name }
      defaultBranchRef { name }
      issues(states: OPEN) { totalCount }
      repositoryTopics(first: 20) { nodes { topic { name } } }
    }
  }
}`;

/**
 * Batched refresh of up to 100 repositories in one GraphQL call — the main advantage
 * of GraphQL here (REST would need one request per repository). Requires a token.
 * Returns refreshed repos and the node ids GitHub reported as missing.
 */
export async function refreshByNodeIds(nodeIds: string[]): Promise<{ repos: Repo[]; missing: string[] }> {
  if (!hasToken()) throw new Error("GraphQL refresh requires GITHUB_TOKEN.");
  const ids = nodeIds.slice(0, 100);
  const res = await request("/graphql", {
    method: "POST",
    body: JSON.stringify({ query: GRAPHQL_REFRESH, variables: { ids } }),
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new GitHubHttpError(res.status, `GraphQL request failed (${res.status})`);
  const body = (await json(res)) as { data?: { nodes?: unknown[]; rateLimit?: { remaining?: number; resetAt?: string } }; errors?: { type?: string; path?: unknown[] }[] };
  if (body.errors?.some((e) => e.type === "RATE_LIMITED")) {
    throw new RateLimitError(new Date(body.data?.rateLimit?.resetAt ?? Date.now() + 3600_000), "primary");
  }
  const nodes = Array.isArray(body.data?.nodes) ? body.data!.nodes : [];
  const now = new Date().toISOString();
  const repos: Repo[] = [];
  const missing: string[] = [];
  ids.forEach((id, i) => {
    const node = nodes[i];
    // GitHub returns null (with a NOT_FOUND error) for deleted or now-private repositories.
    if (node === null || node === undefined) {
      const notFound = body.errors?.some((e) => e.type === "NOT_FOUND" && Array.isArray(e.path) && e.path[1] === i);
      if (notFound) missing.push(id);
      return;
    }
    const repo = parseGraphqlRepo(node, now);
    if (repo && repo.visibility === "public") repos.push(repo);
    else if (repo) missing.push(id);
  });
  const remaining = body.data?.rateLimit?.remaining;
  if (typeof remaining === "number" && remaining < 50) {
    throw new RateLimitError(new Date(body.data?.rateLimit?.resetAt ?? Date.now() + 3600_000), "primary");
  }
  return { repos, missing };
}

/** README as decoded text (bounded), plus its github.com URL. */
export async function getReadme(owner: string, name: string): Promise<{ text: string; htmlUrl: string | null } | null> {
  const res = await request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/readme`);
  if (res.status === 404) return null;
  if (!res.ok) throw new GitHubHttpError(res.status, `README lookup failed (${res.status})`);
  const body = (await json(res)) as { content?: unknown; encoding?: unknown; html_url?: unknown; size?: unknown };
  if (body.encoding !== "base64" || typeof body.content !== "string") return null;
  if (typeof body.size === "number" && body.size > 1_000_000) return { text: "", htmlUrl: typeof body.html_url === "string" ? body.html_url : null };
  const text = Buffer.from(body.content, "base64").toString("utf8").slice(0, 500_000);
  return { text, htmlUrl: typeof body.html_url === "string" ? body.html_url : null };
}

export async function getLatestRelease(owner: string, name: string): Promise<{ tag: string; url: string; publishedAt: string | null } | null> {
  const res = await request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/releases/latest`);
  if (res.status === 404) return null;
  if (!res.ok) throw new GitHubHttpError(res.status, `Release lookup failed (${res.status})`);
  const body = (await json(res)) as { tag_name?: unknown; html_url?: unknown; published_at?: unknown };
  if (typeof body.tag_name !== "string" || typeof body.html_url !== "string") return null;
  return {
    tag: body.tag_name.slice(0, 100),
    url: body.html_url,
    publishedAt: typeof body.published_at === "string" ? body.published_at : null,
  };
}

/** Contributor count via the Link header's last page (per_page=1), without downloading every contributor. */
export async function getContributorCount(owner: string, name: string): Promise<number | null> {
  const res = await request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/contributors?per_page=1&anon=1`);
  if (res.status === 204) return 0;
  if (res.status === 403 || res.status === 404) return null; // very large repos return 403 "too large to list"
  if (!res.ok) return null;
  const link = res.headers.get("link") ?? "";
  const m = /[?&]page=(\d+)>;\s*rel="last"/.exec(link);
  if (m) return Number(m[1]);
  const body = await json(res);
  return Array.isArray(body) ? body.length : null;
}
