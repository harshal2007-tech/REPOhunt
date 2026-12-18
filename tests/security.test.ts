import { describe, expect, it } from "vitest";
import { sanitizeQuery, sanitizeText, sanitizeTopics } from "@/lib/security/text";
import {
  githubArchiveUrl, githubRepoUrl, isSafeGithubRepoUrl, isValidFullName, safeAvatarUrl, safeHomepageUrl, safeInternalPath,
} from "@/lib/security/url";

describe("URL validation", () => {
  it("builds canonical GitHub URLs only from valid parts", () => {
    expect(githubRepoUrl("vercel", "next.js")).toBe("https://github.com/vercel/next.js");
    expect(githubRepoUrl("bad owner", "x")).toBeNull();
    expect(githubRepoUrl("-leadinghyphen", "x")).toBeNull();
    expect(githubRepoUrl("ok", "..")).toBeNull();
    expect(githubRepoUrl("ok", "a/b")).toBeNull();
  });

  it("accepts only https://github.com/{owner}/{repo}", () => {
    expect(isSafeGithubRepoUrl("https://github.com/facebook/react")).toBe(true);
    for (const bad of [
      "javascript:alert(1)",
      "http://github.com/facebook/react",
      "https://github.com.evil.com/a/b",
      "https://evil.com/github.com/a/b",
      "https://user:pass@github.com/a/b",
      "https://github.com/a/b/c",
      "https://github.com/a/b?redirect=evil",
      "//github.com/a/b",
      "data:text/html,<script>",
      42,
    ]) {
      expect(isSafeGithubRepoUrl(bad)).toBe(false);
    }
  });

  it("builds archive URLs and rejects unsafe branch names", () => {
    expect(githubArchiveUrl("facebook", "react", "main")).toBe("https://github.com/facebook/react/archive/refs/heads/main.zip");
    expect(githubArchiveUrl("a", "b", "feature/x y")).toBeNull();
    expect(githubArchiveUrl("a", "b", "release/v1")).toBe("https://github.com/a/b/archive/refs/heads/release/v1.zip");
    expect(githubArchiveUrl("a", "b", "../../etc")).toBeNull();
    expect(githubArchiveUrl("a", "b", "")).toBeNull();
  });

  it("only allows http(s) homepages without credentials", () => {
    expect(safeHomepageUrl("https://react.dev")).toBe("https://react.dev/");
    expect(safeHomepageUrl("react.dev")).toBe("https://react.dev/");
    expect(safeHomepageUrl("javascript:alert(1)")).toBeNull();
    expect(safeHomepageUrl("data:text/html,hi")).toBeNull();
    expect(safeHomepageUrl("https://u:p@site.com")).toBeNull();
    expect(safeHomepageUrl("")).toBeNull();
    expect(safeHomepageUrl(null)).toBeNull();
  });

  it("restricts avatars to GitHub's CDN", () => {
    expect(safeAvatarUrl("https://avatars.githubusercontent.com/u/1?v=4")).toContain("avatars.githubusercontent.com");
    expect(safeAvatarUrl("https://evil.com/a.png")).toBeNull();
  });

  it("blocks open redirects", () => {
    expect(safeInternalPath("/explore?q=x")).toBe("/explore?q=x");
    expect(safeInternalPath("//evil.com")).toBe("/");
    expect(safeInternalPath("https://evil.com")).toBe("/");
    expect(safeInternalPath("/\\evil.com")).toBe("/");
  });

  it("validates full names", () => {
    expect(isValidFullName("openai/codex")).toBe(true);
    expect(isValidFullName("openai/codex/extra")).toBe(false);
    expect(isValidFullName("<script>/x")).toBe(false);
  });
});

describe("text sanitisation", () => {
  it("strips HTML tags and control characters", () => {
    expect(sanitizeText('<img src=x onerror="alert(1)">Hello <b>world</b>')).toBe("Hello world");
    expect(sanitizeText("a\u0000b\u202Ec")).toBe("abc");
    expect(sanitizeText("<script>alert(1)</script>Safe")).toBe("alert(1)Safe");
  });
  it("removes emoji shortcodes but keeps times", () => {
    expect(sanitizeText(":rocket: Fast")).toBe("Fast");
    expect(sanitizeText("Runs at 12:30:45")).toBe("Runs at 12:30:45");
  });
  it("bounds length and handles non-strings", () => {
    expect(sanitizeText("x".repeat(500)).length).toBe(300);
    expect(sanitizeText(undefined)).toBe("");
    expect(sanitizeText({ toString: () => "<b>" })).toBe("");
  });
  it("keeps only valid topics", () => {
    expect(sanitizeTopics(["react", "React", "<x>", "ok-topic", "react", 5])).toEqual(["react", "ok-topic"]);
    expect(sanitizeTopics("nope")).toEqual([]);
  });
  it("bounds queries", () => {
    expect(sanitizeQuery("a".repeat(300)).length).toBe(100);
  });
});
