import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openDb, setDbForTests } from "@/lib/db/client";
import { getFreshness, getRepoByFullName, queryRepos, recomputeTrends, saveRepoDetails, upsertRepos, markUnavailable } from "@/lib/db/store";
import { parseRestRepo } from "@/lib/github/validate";
import { RateLimitError, searchRepositories } from "@/lib/github/client";
import { restRepo } from "./fixtures";

const repo = (id: number, name: string, stars: number, over: Record<string, unknown> = {}) =>
  parseRestRepo(restRepo({ id, name, stargazers_count: stars, ...over }), new Date().toISOString())!;

beforeEach(() => setDbForTests(openDb(":memory:")));

describe("store", () => {
  it("deduplicates repositories by GitHub id across categories", async () => {
    await upsertRepos([repo(1, "alpha", 10), repo(1, "alpha", 12)], { category: "frontend", subcategory: "react" });
    await upsertRepos([repo(1, "alpha", 15)], { category: "testing", subcategory: "jest" });
    const page = await queryRepos({});
    expect(page.total).toBe(1);
    expect(page.items[0]!.stars).toBe(15);
    expect(page.items[0]!.categories.map((c) => c.category).sort()).toEqual(["frontend", "testing"]);
  });

  it("replaces a stale row when a repository name is re-used by a new id", async () => {
    await upsertRepos([repo(1, "alpha", 10)]);
    await upsertRepos([repo(2, "alpha", 3)]);
    const r = await getRepoByFullName("facebook/alpha");
    expect(r?.id).toBe(2);
  });

  it("searches names, descriptions, topics and categories; filters and sorts", async () => {
    await upsertRepos([repo(1, "alpha", 10, { language: "Go" }), repo(2, "beta", 50, { description: "Vector search engine", topics: ["vector"] })], {
      category: "database",
      subcategory: "vector",
    });
    await upsertRepos([repo(3, "gamma", 30, { language: "Rust", license: null })], { category: "cli-tools", subcategory: "general" });
    expect((await queryRepos({ q: "vector" })).items.map((r) => r.id)).toContain(2);
    expect((await queryRepos({ q: "beta" })).items[0]!.id).toBe(2);
    expect((await queryRepos({ q: "database" })).total).toBe(2); // category-name match
    expect((await queryRepos({ language: "Rust" })).items.map((r) => r.id)).toEqual([3]);
    expect((await queryRepos({ license: "none" })).items.map((r) => r.id)).toEqual([3]);
    expect((await queryRepos({ sort: "name" })).items.map((r) => r.name)).toEqual(["alpha", "beta", "gamma"]);
    expect((await queryRepos({ category: "database", subcategory: "vector", sort: "stars" })).items.map((r) => r.id)).toEqual([2, 1]);
    expect((await queryRepos({ q: "100%_" })).total).toBe(0); // LIKE wildcards are escaped
  });

  it("paginates", async () => {
    await upsertRepos(Array.from({ length: 30 }, (_, i) => repo(i + 1, `r${i}`, i)));
    const p2 = await queryRepos({ page: 2, pageSize: 12 });
    expect(p2.items).toHaveLength(12);
    expect(p2.total).toBe(30);
    expect((await queryRepos({ page: 3, pageSize: 12 })).items).toHaveLength(6);
  });

  it("hides unavailable repositories", async () => {
    await upsertRepos([repo(1, "gone", 5)]);
    await markUnavailable([1]);
    expect((await queryRepos({})).total).toBe(0);
  });

  it("never reports trending without snapshot history", async () => {
    await upsertRepos([repo(1, "alpha", 10)]);
    await recomputeTrends();
    const page = await queryRepos({ view: "trending-week" });
    expect(page.total).toBe(0);
    expect(page.notice).toMatch(/Not enough history/);
  });

  it("computes star growth from snapshots", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00Z"));
    await upsertRepos([repo(1, "alpha", 100), repo(2, "beta", 100)]);
    vi.setSystemTime(new Date("2026-12-09T12:00:00Z"));
    await upsertRepos([repo(1, "alpha", 180), repo(2, "beta", 105)]);
    await recomputeTrends(new Date("2026-12-09T12:00:00Z"));
    const page = await queryRepos({ view: "trending-week" });
    expect(page.items.map((r) => [r.id, r.starDelta])).toEqual([[1, 80], [2, 5]]);
    expect(page.items[0]!.trending).toBe(true);
    expect(page.items[1]!.trending).toBe(false);
    vi.useRealTimers();
  });

  it("labels beginner-friendly only with README evidence", async () => {
    await upsertRepos([repo(1, "alpha", 10, { pushed_at: new Date().toISOString() })]);
    expect((await queryRepos({})).items[0]!.beginnerFriendly).toBe(false);
    await saveRepoDetails({
      repoId: 1, readmeFound: true, readmeUrl: null, installHeading: "Installation", installAnchor: "installation", hasGettingStarted: false,
      readmeMentions: [], latestReleaseTag: null, latestReleaseUrl: null, latestReleaseAt: null, contributorsCount: 3,
      fetchedAt: new Date().toISOString(), fetchError: null,
    });
    expect((await queryRepos({})).items[0]!.beginnerFriendly).toBe(true);
    expect((await queryRepos({ beginnerOnly: true })).total).toBe(1);
  });

  it("reports freshness", async () => {
    const f = await getFreshness();
    expect(f.lastRefreshAt).toBeNull();
    expect(f.repoCount).toBe(0);
  });
});

describe("GitHub client", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("raises RateLimitError with the reset time on 403 + remaining=0", async () => {
    const reset = Math.floor(Date.now() / 1000) + 600;
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset) } })));
    await expect(searchRepositories("topic:x")).rejects.toBeInstanceOf(RateLimitError);
    await expect(searchRepositories("topic:x")).rejects.toMatchObject({ resetAt: new Date(reset * 1000) });
  }, 20_000);

  it("honours Retry-After for secondary limits", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 429, headers: { "retry-after": "30" } })));
    await expect(searchRepositories("topic:x")).rejects.toMatchObject({ kind: "secondary" });
  }, 20_000);

  it("skips malformed items and private repos", async () => {
    const body = { total_count: 3, incomplete_results: false, items: [restRepo(), { id: "bad" }, restRepo({ id: 9, name: "p", visibility: "private" })] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })));
    const res = await searchRepositories("topic:x");
    expect(res.repos).toHaveLength(1);
    expect(res.skipped).toBe(2);
  }, 20_000);

  it("treats malformed JSON as an error, not data", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 200 })));
    await expect(searchRepositories("topic:x")).rejects.toThrow(/Malformed/);
  }, 20_000);
});
