import { describe, expect, it } from "vitest";
import { parseGraphqlRepo, parseRestRepo } from "@/lib/github/validate";
import { analyzeReadme, headingAnchor } from "@/lib/github/readme";
import { parseRepoQuery } from "@/lib/query-params";
import { buildSearchQuery } from "@/lib/github/jobs";
import { CATEGORIES } from "@/data/categories";
import { restRepo } from "./fixtures";

describe("GitHub response validation", () => {
  it("parses a valid repository", () => {
    const r = parseRestRepo(restRepo())!;
    expect(r.fullName).toBe("facebook/react");
    expect(r.htmlUrl).toBe("https://github.com/facebook/react");
    expect(r.licenseSpdx).toBe("MIT");
    expect(r.homepage).toBe("https://react.dev/");
  });

  it("rejects malformed repositories", () => {
    expect(parseRestRepo(null)).toBeNull();
    expect(parseRestRepo("x")).toBeNull();
    expect(parseRestRepo(restRepo({ id: "1" }))).toBeNull();
    expect(parseRestRepo(restRepo({ owner: { login: "../etc" } }))).toBeNull();
    expect(parseRestRepo(restRepo({ name: "<script>" }))).toBeNull();
    expect(parseRestRepo(restRepo({ created_at: "not a date" }))).toBeNull();
  });

  it("handles missing metadata safely", () => {
    const r = parseRestRepo(restRepo({ description: null, license: null, language: null, topics: undefined, homepage: "javascript:alert(1)", stargazers_count: -5 }))!;
    expect(r.description).toBe("");
    expect(r.licenseSpdx).toBeNull();
    expect(r.language).toBeNull();
    expect(r.topics).toEqual([]);
    expect(r.homepage).toBeNull();
    expect(r.stars).toBe(0);
  });

  it("never trusts the API's html_url and sanitises descriptions", () => {
    const r = parseRestRepo(restRepo({ html_url: "https://evil.com", description: "<img src=x onerror=alert(1)>Hi" }))!;
    expect(r.htmlUrl).toBe("https://github.com/facebook/react");
    expect(r.description).toBe("Hi");
  });

  it("flags archived repositories", () => {
    expect(parseRestRepo(restRepo({ archived: true }))!.archived).toBe(true);
  });

  it("parses GraphQL nodes", () => {
    const r = parseGraphqlRepo({
      id: "R_1", databaseId: 5, name: "x", description: "d", homepageUrl: null, createdAt: "2025-01-01T00:00:00Z",
      updatedAt: "2025-02-01T00:00:00Z", pushedAt: "2025-02-01T00:00:00Z", isArchived: false, isFork: false, visibility: "PUBLIC",
      forkCount: 2, stargazerCount: 7, owner: { login: "me", avatarUrl: "https://avatars.githubusercontent.com/u/1" },
      primaryLanguage: { name: "Go" }, licenseInfo: { spdxId: "MIT", name: "MIT" }, defaultBranchRef: { name: "trunk" },
      issues: { totalCount: 3 }, repositoryTopics: { nodes: [{ topic: { name: "cli" } }] },
    })!;
    expect(r).toMatchObject({ id: 5, stars: 7, forks: 2, language: "Go", defaultBranch: "trunk", topics: ["cli"], visibility: "public" });
  });
});

describe("README analysis", () => {
  it("finds the installation heading and anchor", () => {
    const md = "# Tool\n\nIntro\n\n## 🚀 Getting Started\n\n```bash\n# Install inside code block is ignored\nnpm install tool\n```\n\n## Usage\n";
    const f = analyzeReadme(md);
    expect(f.installHeading).toBe("🚀 Getting Started");
    expect(f.hasGettingStarted).toBe(true);
    expect(f.mentions).toContain("npm");
  });
  it("handles HTML headings and missing sections", () => {
    expect(analyzeReadme('<h2 align="center">Installation</h2>').installAnchor).toBe("installation");
    expect(analyzeReadme("# Hello\nJust text").installHeading).toBeNull();
    expect(analyzeReadme("").mentions).toEqual([]);
  });
  it("creates GitHub-style anchors", () => {
    expect(headingAnchor("Quick Start (v2)!")).toBe("quick-start-v2");
  });
});

describe("query parameter parsing", () => {
  it("drops unknown or unsafe values", () => {
    const q = parseRepoQuery({ category: "nope", sort: "DROP TABLE", language: "'; --", view: "x", page: "-3", pageSize: "9999", q: "<b>react</b>" });
    expect(q.category).toBeUndefined();
    expect(q.sort).toBeUndefined();
    expect(q.language).toBeUndefined();
    expect(q.view).toBeUndefined();
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(60);
    expect(q.q).toBe("react");
  });
  it("keeps valid filters", () => {
    const q = parseRepoQuery(new URLSearchParams("category=frontend&sub=react&language=TypeScript&license=MIT&sort=updated&ids=1,2,x"));
    expect(q).toMatchObject({ category: "frontend", subcategory: "react", language: "TypeScript", license: "MIT", sort: "updated", ids: [1, 2] });
    expect(parseRepoQuery({ category: "frontend", sub: "django" }).subcategory).toBeUndefined();
    expect(parseRepoQuery({ sort: "trending" }).trend).toBe("week");
  });
});

describe("category catalogue", () => {
  it("defines 37 categories with unique slugs and queries", () => {
    expect(CATEGORIES).toHaveLength(37);
    expect(new Set(CATEGORIES.map((c) => c.slug)).size).toBe(37);
    for (const c of CATEGORIES) {
      expect(c.subcategories.length).toBeGreaterThan(0);
      expect(new Set(c.subcategories.map((s) => s.slug)).size).toBe(c.subcategories.length);
      for (const s of c.subcategories) expect(s.queries.length).toBeGreaterThan(0);
    }
  });
  it("adds relative date and quality qualifiers", () => {
    const q = buildSearchQuery("topic:react", { minStars: 100, activeWithinDays: 540 });
    expect(q).toMatch(/^topic:react fork:false archived:false stars:>=100 pushed:>=\d{4}-\d{2}-\d{2}$/);
    expect(buildSearchQuery("repo:openai/codex", { minStars: 100, activeWithinDays: 540 })).toBe("repo:openai/codex fork:false");
  });
});
