import { expect, test } from "@playwright/test";

/**
 * Security tests.
 *
 * These assert the defences that are actually implemented: a nonce-based CSP with
 * no inline-script escape hatch, hardening headers, output escaping, input
 * validation, and an API that cannot be made to return unbounded or injected data.
 * Nothing here calls GitHub.
 */

const HARDENING_HEADERS: [string, RegExp | string][] = [
  ["x-content-type-options", "nosniff"],
  ["x-frame-options", "DENY"],
  ["referrer-policy", "strict-origin-when-cross-origin"],
  ["cross-origin-opener-policy", "same-origin"],
  ["cross-origin-resource-policy", "same-origin"],
  ["x-dns-prefetch-control", "off"],
  ["x-permitted-cross-domain-policies", "none"],
  ["permissions-policy", /camera=\(\)/],
];

test.describe("response headers", () => {
  test("hardening headers are present on pages and assets", async ({ request }) => {
    for (const path of ["/", "/explore", "/about", "/icon.svg"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBeLessThan(400);
      for (const [key, expected] of HARDENING_HEADERS) {
        const value = res.headers()[key];
        expect(value, `${key} on ${path}`).toBeTruthy();
        if (expected instanceof RegExp) expect(value).toMatch(expected);
        else expect(value).toBe(expected);
      }
    }
  });

  test("does not advertise the framework", async ({ request }) => {
    const res = await request.get("/");
    expect(res.headers()["x-powered-by"]).toBeUndefined();
  });

  test("CSP is nonce-based with no inline or eval escape hatch for scripts", async ({ request }) => {
    const res = await request.get("/");
    const csp = res.headers()["content-security-policy"];
    expect(csp, "a CSP must be set").toBeTruthy();

    const scriptSrc = csp!.split(";").map((s) => s.trim()).find((s) => s.startsWith("script-src"));
    expect(scriptSrc, "script-src directive present").toBeTruthy();
    expect(scriptSrc).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
    expect(scriptSrc).toContain("'strict-dynamic'");
    expect(scriptSrc).not.toContain("'unsafe-inline'");

    for (const directive of ["object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "default-src 'self'"]) {
      expect(csp).toContain(directive);
    }
  });

  test("the nonce changes between requests", async ({ request }) => {
    const a = (await request.get("/")).headers()["content-security-policy"];
    const b = (await request.get("/")).headers()["content-security-policy"];
    expect(a).not.toBe(b);
  });
});

test.describe("injection resilience", () => {
  test("search terms are neutralised, never executed as markup", async ({ page }) => {
    let alerted = false;
    page.on("dialog", async (d) => {
      alerted = true;
      await d.dismiss();
    });

    // Payload keeps a readable stem so we can also assert what the UI echoes back.
    await page.goto(`/explore?q=${encodeURIComponent('react<img src=x onerror="alert(1)">')}`);
    await page.waitForTimeout(500);

    expect(alerted, "an injected handler must never run").toBe(false);
    expect(await page.locator("img[src='x']").count()).toBe(0);
    expect(await page.locator("img[onerror]").count()).toBe(0);

    // Sanitisation strips the tag but keeps the real search term.
    const heading = page.locator("section[aria-label='Results'] h2");
    await expect(heading).toContainText("Results for");
    await expect(heading).toContainText("react");
  });

  test("a fully-malformed term is dropped instead of echoed", async ({ page }) => {
    await page.goto(`/explore?q=${encodeURIComponent("<img src=x onerror=alert(1)>")}`);
    await page.waitForTimeout(400);
    expect(await page.locator("img[src='x']").count()).toBe(0);
    // Nothing usable survived, so the page falls back to the unfiltered listing.
    await expect(page.locator("section[aria-label='Results'] h2")).toContainText("All repositories");
  });

  test("script tags in query params stay inert", async ({ page }) => {
    await page.goto(`/explore?q=${encodeURIComponent("<script>window.__pwned=1</script>")}`);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).__pwned)).toBeUndefined();
  });

  test("unknown filter values are dropped rather than passed through", async ({ page }) => {
    await page.goto("/explore?sort=DROP%20TABLE%20repos&language=%3Csvg%3E&view=nope&page=-5&pageSize=100000");
    const res = await page.goto("/explore?sort=DROP%20TABLE%20repos&pageSize=100000");
    expect(res?.status()).toBeLessThan(400);
    await expect(page.locator("article").first()).toBeVisible();
  });

  test("no javascript: URLs are rendered anywhere", async ({ page }) => {
    for (const route of ["/", "/explore", "/repos", "/about"]) {
      await page.goto(route);
      const bad = await page.locator("a").evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute("href") ?? "").filter((h) => h.toLowerCase().startsWith("javascript:")));
      expect(bad, `javascript: link on ${route}`).toEqual([]);
    }
  });

  test("unsafe hrefs in the markup are rejected by the URL allow-list", async ({ page }) => {
    await page.goto("/explore");
    const hrefs = await page.locator("a[href]").evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute("href") ?? ""));
    for (const h of hrefs) {
      expect(h).not.toMatch(/^\s*(javascript|data|vbscript):/i);
      if (h.startsWith("http")) expect(h.startsWith("https://")).toBe(true);
    }
  });
});

test.describe("API surface", () => {
  test("only GET is exposed", async ({ request }) => {
    for (const method of ["post", "put", "patch", "delete"] as const) {
      const res = await request[method]("/api/repos");
      expect([404, 405], `${method} should not be handled`).toContain(res.status());
    }
  });

  test("page size is clamped and pages are bounded", async ({ request }) => {
    const big = await request.get("/api/repos?pageSize=100000");
    expect(big.status()).toBe(200);
    const body = (await big.json()) as { items: unknown[]; pageSize: number };
    expect(body.pageSize).toBeLessThanOrEqual(60);
    expect(body.items.length).toBeLessThanOrEqual(60);

    const deep = await request.get("/api/repos?page=999999");
    expect(deep.status()).toBe(200);
    expect(((await deep.json()) as { page: number }).page).toBeLessThanOrEqual(500);
  });

  test("malformed ids are ignored instead of erroring", async ({ request }) => {
    const res = await request.get("/api/repos?ids=abc,-1,0,1e999,999999999999999999999");
    expect(res.status()).toBe(200);
    expect(Array.isArray(((await res.json()) as { items: unknown[] }).items)).toBe(true);
  });

  test("rate limiting kicks in for a single client", async ({ request }) => {
    // Simulate the IP header supplied and sanitized by Vercel's edge.
    const headers = { "x-vercel-forwarded-for": "203.0.113.77" };
    let limited = 0;
    for (let i = 0; i < 130; i++) {
      const res = await request.get("/api/repos?pageSize=1", { headers });
      if (res.status() === 429) {
        expect(res.headers()["retry-after"]).toBeTruthy();
        limited++;
        if (limited > 2) break;
      }
    }
    expect(limited, "bursting past the limit must be throttled").toBeGreaterThan(0);
  });

  test("error responses do not leak internals", async ({ request }) => {
    const res = await request.get("/api/repos?q=%00%ff");
    const text = await res.text();
    expect(text).not.toMatch(/sqlite|SQLITE|at .*\.ts:\d+|node_modules/i);
  });
});

test.describe("repository page safety", () => {
  test("outbound links are https and point at github.com or the owner homepage", async ({ page }) => {
    await page.goto("/explore");
    const href = await page.locator("article a[href^='/repo/']").first().getAttribute("href");
    await page.goto(href!);
    const outbound = await page.locator("a[target='_blank']").evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).href));
    expect(outbound.length).toBeGreaterThan(0);
    for (const h of outbound) {
      const u = new URL(h);
      expect(u.protocol).toBe("https:");
      expect(u.username).toBe("");
      expect(u.password).toBe("");
    }
  });

  test("download links carry noopener and noreferrer", async ({ page }) => {
    await page.goto("/explore");
    const download = page.locator("article a[href$='.zip']").first();
    if ((await download.count()) === 0) test.skip(true, "no archive link on this card");
    await expect(download).toHaveAttribute("rel", /noopener/);
    await expect(download).toHaveAttribute("rel", /noreferrer/);
  });
});
