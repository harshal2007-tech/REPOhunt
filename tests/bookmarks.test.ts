import { describe, expect, it } from "vitest";
import { __test } from "@/lib/bookmarks";

describe("bookmark validation (localStorage data is untrusted)", () => {
  const good = {
    id: 1, owner: "facebook", name: "react", fullName: "x", htmlUrl: "https://evil.com", description: "<b>UI</b>", stars: 5, forks: 1,
    language: "JavaScript", licenseSpdx: "MIT", pushedAt: "2026-01-01T00:00:00Z", defaultBranch: "main", archived: false, category: "frontend",
    savedAt: "2026-01-02T00:00:00Z",
  };
  it("rebuilds the URL from owner/name and sanitises text", () => {
    const b = __test.validate(good)!;
    expect(b.htmlUrl).toBe("https://github.com/facebook/react");
    expect(b.fullName).toBe("facebook/react");
    expect(b.description).toBe("UI");
  });
  it("rejects tampered entries", () => {
    expect(__test.validate({ ...good, owner: "javascript:" })).toBeNull();
    expect(__test.validate({ ...good, id: "1" })).toBeNull();
    expect(__test.validate(null)).toBeNull();
    expect(__test.validate({ ...good, category: "<script>" })!.category).toBeNull();
    expect(__test.validate({ ...good, stars: -1 })!.stars).toBe(0);
  });
});
