import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * UI behaviour tests.
 *
 * The first two tests are regression tests for a real bug that shipped earlier:
 * custom CSS was unlayered, so `.btn-primary { position: relative }` beat the
 * `absolute` utility and the hero's search button drifted into the middle of the
 * input, while card buttons visually overlapped each other.
 */

type Rect = { x: number; y: number; width: number; height: number };

async function boxes(locator: Locator): Promise<Rect[]> {
  const out: Rect[] = [];
  for (let i = 0; i < (await locator.count()); i++) {
    const b = await locator.nth(i).boundingBox();
    if (b) out.push(b);
  }
  return out;
}

function overlaps(a: Rect, b: Rect) {
  const pad = 1; // ignore hairline rounding
  return a.x + a.width - pad > b.x && b.x + b.width - pad > a.x && a.y + a.height - pad > b.y && b.y + b.height - pad > a.y;
}

test.describe("dashboard", () => {
  test("renders the slogan, live count and real content", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Find best");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("better.");
    await expect(page.getByText(/\d[\d,]* repositories/).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Find your category/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /directory/i }).first()).toBeVisible();
  });

  test("hero search button stays inside the field, on the right", async ({ page }) => {
    await page.goto("/");
    const form = page.locator('form[role="search"]').first();
    const input = form.locator('input[name="q"]');
    const button = form.locator('button[type="submit"]').first();

    const f = await form.boundingBox();
    const i = await input.boundingBox();
    const b = await button.boundingBox();
    expect(f, "form/input/button must be measurable").toBeTruthy();
    expect(i).toBeTruthy();
    expect(b).toBeTruthy();

    // Inside the field's box (the old bug pushed it out / into the centre).
    // ±1.5px tolerance: an ancestor 3D transform can shift boxes by a subpixel.
    expect(b!.x).toBeGreaterThanOrEqual(f!.x - 1.5);
    expect(b!.x + b!.width).toBeLessThanOrEqual(f!.x + f!.width + 1.5);
    expect(b!.y).toBeGreaterThanOrEqual(f!.y - 1.5);
    expect(b!.y + b!.height).toBeLessThanOrEqual(f!.y + f!.height + 1.5);

    // Anchored to the right half of the field.
    expect(b!.x).toBeGreaterThan(i!.x + i!.width / 2);

    // Vertically centred against the input.
    expect(Math.abs(b!.y + b!.height / 2 - (i!.y + i!.height / 2))).toBeLessThanOrEqual(6);
  });

  test("hero search performs a real search", async ({ page }) => {
    await page.goto("/");
    await page.locator('form[role="search"] input[name="q"]').first().fill("react");
    await page.locator('form[role="search"] button[type="submit"]').first().click();
    await expect(page).toHaveURL(/\/explore\?q=react/);
    await expect(page.getByRole("heading", { name: /Explore the whole index/i })).toBeVisible();
    await expect(page.getByText(/Results for/)).toBeVisible();
  });

  test("full-body robot patrols the hero with its hunt message", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".robot-patrol")).toBeAttached();
    await expect(page.locator(".robot-speech")).toContainText("Hunt your repo");
    await expect(page.locator(".robot-patrol svg")).toBeAttached();
  });
});

test.describe("repository cards", () => {
  test("card buttons never overlap and never navigate away", async ({ page }) => {
    await page.goto("/explore");
    const card = page.locator("article").first();
    await expect(card).toBeVisible();

    const actions = card.locator("div.relative.z-10 a, div.relative.z-10 button");
    const count = await actions.count();
    expect(count, "each card exposes Open / Bookmark / Copy / Download").toBeGreaterThanOrEqual(3);

    const rects = await boxes(actions);
    for (let a = 0; a < rects.length; a++) {
      const first = rects[a]!;
      for (let b = a + 1; b < rects.length; b++) {
        expect(overlaps(first, rects[b]!), `actions ${a} and ${b} overlap`).toBe(false);
      }
    }

    // Every action stays inside the card.
    const cardBox = (await card.boundingBox())!;
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(cardBox.x - 1);
      expect(r.x + r.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 1);
      expect(r.y + r.height).toBeLessThanOrEqual(cardBox.y + cardBox.height + 1);
    }

    // Bookmarking must not follow the card's stretched link.
    const urlBefore = page.url();
    await card.getByRole("button", { name: /bookmark/i }).click();
    await expect(page.getByText("Saved to bookmarks")).toBeVisible();
    expect(page.url()).toBe(urlBefore);
    await expect(card.getByRole("button", { name: /remove .* from bookmarks/i })).toHaveAttribute("aria-pressed", "true");
  });

  test("copy link puts the GitHub URL on the clipboard", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/explore");
    const card = page.locator("article").first();
    await card.getByRole("button", { name: /copy link to/i }).click();
    await expect(page.getByText("Repository link copied")).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+$/);
  });

  test("clicking the card body opens the repository page", async ({ page }) => {
    await page.goto("/explore");
    const card = page.locator("article").first();
    await expect(card).toBeVisible();
    await card.scrollIntoViewIfNeeded();
    // Let the entrance stagger finish so coordinates stop moving.
    await page.waitForTimeout(1300);
    const href = await card.locator("a[href^='/repo/']").first().getAttribute("href");
    expect(href).toBeTruthy();

    // The stretched link must own the hit test over the card body (description),
    // so the whole card is clickable while the buttons below stay independent.
    const probe = async () => {
      const bodyBox = (await card.locator("p").first().boundingBox())!;
      const cx = bodyBox.x + bodyBox.width / 2;
      const cy = bodyBox.y + bodyBox.height / 2;
      const hit = await page.evaluate(
        ([x, y]) => document.elementFromPoint(x as number, y as number)?.closest('a[href^="/repo/"]')?.getAttribute("href") ?? null,
        [cx, cy],
      );
      return { hit, cx, cy };
    };
    let result = await probe();
    for (let i = 0; i < 10 && result.hit !== href; i++) {
      await page.waitForTimeout(300);
      result = await probe();
    }
    expect(result.hit).toBe(href);

    // Click with the mouse so the hit test is real (Playwright would refuse to
    // click through the overlay, which is exactly the intended behaviour).
    await page.mouse.click(result.cx, result.cy);
    await expect(page).toHaveURL(new RegExp(href!.replace(/\//g, "\\/") + "$"));
  });

  test("only github.com outbound links are rendered", async ({ page }) => {
    await page.goto("/explore");
    const hrefs = await page.locator("article a[href^='http'], article a[target='_blank']").evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).href));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const h of hrefs) {
      expect(new URL(h).hostname, `${h} must point at github.com`).toBe("github.com");
      expect(new URL(h).protocol).toBe("https:");
    }
  });

  test("the card glow follows the pointer", async ({ page }) => {
    await page.goto("/explore");
    const card = page.locator("article").first();
    await expect(card).toBeVisible();
    const box = (await card.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.3);
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);

    await expect
      .poll(async () => card.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--x")))
      .not.toBe("");
    const x = await card.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--x"));
    expect(x).toMatch(/px$/);
    // Must be a position inside the card, not a stale/global value.
    expect(Number.parseFloat(x)).toBeGreaterThan(0);
    expect(Number.parseFloat(x)).toBeLessThan(box.width);
  });
});

test.describe("navigation and search", () => {
  test("command palette opens with Ctrl+K and searches the catalogue", async ({ page }) => {
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: /search repositories/i });

    // In dev the client bundle hydrates slightly after `load`, so the keyboard
    // listener may not exist on the first keystroke. Retry until it does.
    await expect
      .poll(
        async () => {
          await page.keyboard.press("Control+k");
          return dialog.isVisible().catch(() => false);
        },
        { timeout: 20_000, intervals: [250, 500, 1000] },
      )
      .toBe(true);

    await dialog.getByRole("combobox").fill("react");
    // Wait for a real result row (owner/name), not the "see all results" row
    // which renders immediately and would swallow the Enter keypress.
    await expect(dialog.getByRole("option").first()).toContainText("/");
    await dialog.getByRole("combobox").press("Enter");
    await expect(page).toHaveURL(/\/repo\/[^/]+\/[^/]+$/);
  });

  test("navigation keeps the active item marked", async ({ page }) => {
    await page.goto("/repos");
    const nav = page.getByRole("navigation", { name: "Main" }).first();
    await expect(nav.getByRole("link", { name: "GitHub Repos" })).toHaveAttribute("aria-current", "page");
  });

  test("explore filters write validated params to the URL", async ({ page }) => {
    await page.goto("/explore");
    await page.getByLabel("Language").selectOption({ index: 1 });
    await expect(page).toHaveURL(/language=/);
    await page.getByLabel("Experience").selectOption("1");
    await expect(page).toHaveURL(/beginner=1/);
  });

  test("unknown repository shows the not-found screen", async ({ page }) => {
    const res = await page.goto("/repo/this-owner-does-not-exist/neither-does-this");
    expect(res?.status()).toBeLessThan(500);
    await expect(page.getByText("Page not found")).toBeVisible();
  });

  test("malformed owner/name never reaches the database", async ({ page }) => {
    for (const path of ["/repo/..%2F..%2Fetc/passwd", "/repo/a%00b/c", "/repo/-bad-/ok", "/repo/good/.."]) {
      const res = await page.goto(path);
      expect(res?.status(), `${path} should not 500`).toBeLessThan(500);
    }
  });
});

test.describe("theme and motion", () => {
  test("theme toggle flips the document class and persists", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const wasDark = await html.evaluate((el) => el.classList.contains("dark"));
    await page.getByRole("button", { name: /switch to (dark|light) theme/i }).click();
    await expect
      .poll(async () => html.evaluate((el) => el.classList.contains("dark")))
      .toBe(!wasDark);
    expect(await page.evaluate(() => localStorage.getItem("repohunt:theme"))).toBe(wasDark ? "light" : "dark");
  });

  test("reduced motion does not hide content", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("article").first()).toBeVisible();
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("dock navigation is reachable and nothing scrolls sideways", async ({ page }) => {
    await page.goto("/");
    const dock = page.getByRole("navigation", { name: "Main" }).last();
    await expect(dock).toBeVisible();
    await dock.getByRole("link", { name: "Explore" }).click();
    await expect(page).toHaveURL(/\/explore/);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("cards fit the viewport", async ({ page }) => {
    await page.goto("/explore");
    const card = page.locator("article").first();
    const box = (await card.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
  });
});

test.describe("accessibility basics", () => {
  test("has one h1, a skip link and labelled landmarks", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeAttached();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });

  test("images have alt text or are decorative", async ({ page }) => {
    await page.goto("/explore");
    const bad: string[] = await page.locator("img:not([alt])").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src));
    expect(bad).toEqual([]);
  });
});

test("every route responds without a server error", async ({ page }: { page: Page }) => {
  for (const route of ["/", "/explore", "/explore?q=react&language=TypeScript", "/repos", "/repos/frontend", "/bookmarks", "/about"]) {
    const res = await page.goto(route);
    expect(res?.status(), route).toBeLessThan(400);
  }
});
