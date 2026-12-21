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
  test("renders the poster slogan, live count and real content", async ({ page }) => {
    await page.goto("/");
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    await expect(h1).toContainText(/hunt your repo/i);
    await expect(h1).toContainText("HUNT");
    await expect(h1).toContainText("Repo");
    const say = page.locator(".hero-say");
    await expect(say).toContainText("Aegis says");
    await expect(say).toContainText("No GitHub needed");
    await expect(page.getByRole("link", { name: /Built for beginners/i })).toBeVisible();
    await expect(page.getByText(/\d[\d,]* repositories/).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Find your category/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /directory/i }).first()).toBeVisible();
    // The slogan card holds Aegis on its own runway; the spinning GitHub coin leads the orbit stage.
    await expect(page.locator(".hero-say-tail")).toHaveCount(0);
    await expect(say.locator(".robot-art")).toBeVisible();
    await expect(say.locator(".hero-runway .robot-patrol")).toBeAttached();
    await expect(page.locator(".bot-voice")).toHaveCount(0);
    await expect(page.locator(".hero-scene .robot-art")).toHaveCount(0);
    await expect(page.locator(".hero-scene .hero-coin .coin")).toBeVisible();
  });

  test("hero badge row sits clearly below the sticky header, never touching it", async ({ page }) => {
    await page.goto("/");
    const header = (await page.locator(".glass-header").boundingBox())!;
    const badges = (await page.locator(".hero-badges").boundingBox())!;
    expect(badges.y - (header.y + header.height)).toBeGreaterThanOrEqual(12);
  });

  test("dashboard keeps Beginner-friendly picks without Trending, Recently updated, Most starred or Rising stars", async ({ page }) => {
    await page.goto("/");
    const main = page.locator("main");
    await expect(main.getByRole("heading", { name: "Find your category" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Beginner-friendly picks" })).toBeVisible();
    await expect(main.getByRole("heading", { name: /Trending repositories/i })).toHaveCount(0);
    await expect(main.locator(".tab-liquid")).toHaveCount(0);
    await expect(main.getByRole("heading", { name: "Recently updated" })).toHaveCount(0);
    await expect(main.getByRole("heading", { name: /Most starred/i })).toHaveCount(0);
    await expect(main.getByRole("heading", { name: /Rising stars/i })).toHaveCount(0);
    await expect(main.getByRole("link", { name: /Recently updated/i })).toHaveCount(0);
    await expect(main.getByRole("link", { name: /Most starred/i })).toHaveCount(0);
    await expect(main.getByRole("link", { name: /Rising stars/i })).toHaveCount(0);
  });

  test("About is trimmed to four info cards and four beginner-first FAQs", async ({ page }) => {
    await page.goto("/about");
    const main = page.locator("main");
    await expect(main.locator("div.stagger > section.funky-card")).toHaveCount(4);
    for (const title of ["What RepoHunt does", "Why it was created", "How information is collected", "Privacy and safety"]) {
      await expect(main.getByRole("heading", { name: title, level: 2 })).toBeVisible();
    }
    await expect(main.getByText("Who it helps", { exact: true })).toHaveCount(0);
    await expect(main.getByText("How discovery works", { exact: true })).toHaveCount(0);
    const faq = main.locator("details");
    await expect(faq).toHaveCount(4);
    await expect(faq.first()).toContainText("Do I need to know GitHub to use RepoHunt?");
    await expect(main.getByText(/Rising stars/i)).toHaveCount(0);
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

  test("full-body Aegis mascot stands poised in place and ONLY waves its hand", async ({ page }) => {
    await page.goto("/");
    const patrol = page.locator(".robot-patrol");
    await expect(patrol).toBeAttached();
    await expect(page.locator(".hero-say")).toContainText("Aegis says");
    await expect(page.locator(".hero-say")).toContainText("HUNT");
    await expect(page.locator(".hero-say")).toContainText("Repo");
    await expect(page.locator(".bot-voice")).toHaveCount(0);
    await expect(page.locator(".robot-patrol svg.robot-art")).toBeAttached();
    // full humanoid mech: head/eyes, arc reactor torso, pelvis, both arms + legs, layered pauldrons, crest/ear lights
    for (const part of [
      ".bot-head",
      ".bot-eyes",
      ".bot-neck",
      ".bot-torso",
      ".bot-core",
      ".bot-pelvis",
      ".bot-pauldron-l",
      ".bot-pauldron-r",
      ".bot-leg-l",
      ".bot-leg-r",
      ".bot-arm-upper",
      ".bot-arm-wave",
      ".bot-elbow-cap",
      ".bot-arm-swing",
      ".bot-crest-light",
      ".bot-ear-light",
    ]) {
      await expect(page.locator(part).first()).toBeAttached();
    }
    await expect(page.locator(".bot-ear-light")).toHaveCount(2);

    // Hand-wave ONLY: the forearm+hand animates smoothly while body, head, legs, and resting arm stay still.
    const states = await page.evaluate(() => {
      const read = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const cs = getComputedStyle(el);
        return { name: cs.animationName, state: cs.animationPlayState };
      };
      return {
        wave: read(".robot-art .bot-arm-wave"),
        patrol: read(".robot-patrol"),
        bob: read(".robot-bob"),
        head: read(".robot-art .bot-head"),
        legL: read(".robot-art .bot-leg-l"),
        legR: read(".robot-art .bot-leg-r"),
        armSwing: read(".robot-art .bot-arm-swing"),
      };
    });
    expect(states.wave).toEqual({ name: "bot-wave", state: "running" });
    expect(states.patrol?.name).toBe("none");
    expect(states.bob?.name).toBe("none");
    expect(states.head?.name).toBe("none");
    expect(states.legL?.name).toBe("none");
    expect(states.legR?.name).toBe("none");
    expect(states.armSwing?.name).toBe("none");

    // Aegis lives inside the slogan card, not out in the coin column.
    const card = (await page.locator(".hero-say").boundingBox())!;
    const robotBox = (await page.locator(".hero-say .robot-art").boundingBox())!;
    expect(robotBox.x).toBeGreaterThanOrEqual(card.x);
    expect(robotBox.x + robotBox.width).toBeLessThanOrEqual(card.x + card.width);
    expect(robotBox.y).toBeGreaterThanOrEqual(card.y);
    expect(robotBox.y + robotBox.height).toBeLessThanOrEqual(card.y + card.height);
    await expect(page.locator(".hero-scene .robot-art")).toHaveCount(0);

    // Stationary stance inside the bounded runway while the hand actively waves.
    const runway = (await page.locator(".hero-runway").boundingBox())!;
    const vh = page.viewportSize()!.height;
    const p1 = (await patrol.boundingBox())!;
    const handTransforms: string[] = [];
    for (let i = 0; i < 4; i++) {
      const p = (await patrol.boundingBox())!;
      expect(p.x).toBeGreaterThanOrEqual(runway.x - 1);
      expect(p.x + p.width).toBeLessThanOrEqual(runway.x + runway.width + 1);
      expect(p.y).toBeGreaterThanOrEqual(runway.y - 1);
      expect(p.y + p.height).toBeLessThanOrEqual(Math.min(runway.y + runway.height, vh) + 1);
      handTransforms.push(await page.locator(".robot-art .bot-arm-wave").evaluate((el) => getComputedStyle(el).transform));
      await page.waitForTimeout(260);
    }
    const p2 = (await patrol.boundingBox())!;
    expect(Math.abs(p2.x - p1.x), "Aegis stays planted without patrolling").toBeLessThanOrEqual(0.5);
    expect(Math.abs(p2.y - p1.y), "Aegis stays planted without bobbing").toBeLessThanOrEqual(0.5);
    expect(handTransforms.some((t) => t !== handTransforms[0]), "Aegis waves its hand smoothly").toBe(true);
  });

  test("hero animations run smoothly: GitHub coin, aura ring, dot carousel, swoosh, and waving hand", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" }); // OS hint must not blank the site
    await page.goto("/");
    const running = await page.evaluate(() => {
      const sels = [
        ".hero-swoosh path",
        ".coin",
        ".coin-float",
        ".coin-aura",
        ".ring-carousel",
        ".robot-art .bot-arm-wave",
      ];
      return sels.map((sel) => {
        const el = document.querySelector(sel);
        if (!el) return { sel, name: null, state: null };
        const cs = getComputedStyle(el);
        return { sel, name: cs.animationName, state: cs.animationPlayState };
      });
    });
    for (const r of running) {
      expect(r.name, `${r.sel} must have an animation`).toBeTruthy();
      expect(r.name, `${r.sel} animation`).not.toBe("none");
      expect(r.state, `${r.sel} must be running`).toBe("running");
    }
    // Actual motion: coin, aura ring, dot ring carousel, and Aegis's hand all move over time.
    const snap = () =>
      page.evaluate(() => ({
        coin: getComputedStyle(document.querySelector(".coin")!).transform,
        aura: getComputedStyle(document.querySelector(".coin-aura")!).transform,
        ring: getComputedStyle(document.querySelector(".ring-carousel")!).transform,
        wave: getComputedStyle(document.querySelector(".robot-art .bot-arm-wave")!).transform,
      }));
    const snaps = [await snap()];
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(260);
      snaps.push(await snap());
    }
    const moved = (key: keyof (typeof snaps)[number]) => snaps.some((s) => s[key] !== snaps[0]![key]);
    expect(moved("coin"), "coin spins").toBe(true);
    expect(moved("aura"), "coin aura rotates").toBe(true);
    expect(moved("ring"), "dot ring carousel turns").toBe(true);
    expect(moved("wave"), "Aegis hand waves").toBe(true);
  });

  test("scrolling the dashboard never leaves reveal sections stuck invisible", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(async () => {
      const h = document.body.scrollHeight;
      for (let y = 0; y <= h; y += 360) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 90));
      }
      window.scrollTo(0, h);
    });
    await page.waitForTimeout(750);
    const stuck = await page.evaluate(() => {
      const els = [...document.querySelectorAll("[data-reveal], [data-reveal-group] > *")];
      return els.filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.9).length;
    });
    expect(stuck, "zero reveal items should be stuck invisible after scrolling").toBe(0);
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

    await expect(dialog.getByRole("button", { name: "Close search" })).toBeVisible();
    await expect(dialog.locator("kbd")).toHaveCount(0);

    await dialog.getByRole("combobox").fill("react");
    // Wait for a real result row (owner/name), not the "see all results" row
    // which renders immediately and would swallow the Enter keypress.
    await expect(dialog.getByRole("option").first()).toContainText("/");
    await dialog.getByRole("combobox").press("Enter");
    await expect(page).toHaveURL(/\/repo\/[^/]+\/[^/]+$/);
  });

  test("command search shows only the X close button and still closes with Escape", async ({ page }) => {
    await page.goto("/");
    const trigger = page.locator('button[aria-label="Search repositories"]').first();
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: /search repositories/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close search" })).toBeVisible();
    await expect(dialog.locator("kbd")).toHaveCount(0);
    await expect(dialog.getByText(/^Esc$/i)).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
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

  test("hero accent pair and scribbles follow the light and dark themes", async ({ page }) => {
    await page.goto("/");
    const read = () =>
      page.evaluate(() => {
        const stage = document.querySelector(".paper-stage")!;
        const path = document.querySelector(".scribble path")!;
        return {
          accent: getComputedStyle(stage).getPropertyValue("--hero-accent").trim(),
          accent2: getComputedStyle(stage).getPropertyValue("--hero-accent-2").trim(),
          stroke: getComputedStyle(path).stroke.replace(/\s+/g, ""),
          dark: document.documentElement.classList.contains("dark"),
        };
      });

    if ((await read()).dark) await page.getByRole("button", { name: /switch to light theme/i }).click();
    const light = await read();
    expect(light.dark).toBe(false);
    expect(light.accent).toBe("#4a5cf0");
    expect(light.accent2).toBe("#7c4dff");
    expect(light.stroke).toBe("rgb(74,92,240)");

    await page.getByRole("button", { name: /switch to dark theme/i }).click();
    await expect.poll(async () => (await read()).dark).toBe(true);
    const dark = await read();
    expect(dark.accent).toBe("#e4e8f0");
    expect(dark.accent2).toBe("#9aa4b6");
    expect(dark.stroke).toBe("rgb(228,232,240)");
  });

  test("OS reduced-motion does not blank the site or stop its animations", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("article").first()).toBeVisible();
    const wave = await page.locator(".robot-art .bot-arm-wave").evaluate((el) => ({
      name: getComputedStyle(el).animationName,
      state: getComputedStyle(el).animationPlayState,
    }));
    expect(wave).toEqual({ name: "bot-wave", state: "running" });
    await expect(page.locator(".coin")).toHaveCSS("animation-name", "coin-spin");
    await expect(page.locator(".coin-aura")).toHaveCSS("animation-name", "spin-slow");
    await expect(page.locator(".hero-swoosh path").first()).toHaveCSS("animation-name", "swoosh-draw");
  });

  test("header motion toggle pauses every animation, keeps content visible and persists", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(page.locator(".robot-art .bot-arm-wave")).toHaveCSS("animation-name", "bot-wave");
    await expect(page.locator(".coin")).toHaveCSS("animation-name", "coin-spin");
    await page.getByRole("button", { name: "Pause animations" }).click();
    await expect(html).toHaveClass(/motion-off/);
    expect(await page.evaluate(() => localStorage.getItem("repohunt:motion"))).toBe("off");
    await expect(page.locator(".robot-art .bot-arm-wave")).toHaveCSS("animation-name", "none");
    await expect(page.locator(".coin")).toHaveCSS("animation-name", "none");
    await expect(page.locator(".coin-aura")).toHaveCSS("animation-name", "none");
    // Anything GSAP/ScrollTrigger was holding back must be fully visible while paused.
    await expect(page.locator("[data-reveal]").first()).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-reveal-group] > *").first()).toHaveCSS("opacity", "1");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Hidden-until-animated hero pieces fall back to a visible base state when paused.
    await expect(page.locator(".hero-title .rl").first()).toBeVisible();
    await expect(page.locator(".hero-title .rl").first()).toHaveCSS("opacity", "1");
    const swooshOffset = await page.locator(".hero-swoosh path").first().evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset));
    expect(swooshOffset, "underline stays drawn when motion is paused").toBe(0);
    const sayBox = (await page.locator(".hero-say").boundingBox())!;
    expect(sayBox.height).toBeGreaterThan(100);

    await page.reload();
    await expect(html).toHaveClass(/motion-off/);
    await expect(page.locator(".robot-art .bot-arm-wave")).toHaveCSS("animation-name", "none");
    await expect(page.locator("[data-reveal]").first()).toHaveCSS("opacity", "1");

    await page.getByRole("button", { name: "Resume animations" }).click();
    await expect(html).not.toHaveClass(/motion-off/);
    await expect(page.locator(".robot-art .bot-arm-wave")).toHaveCSS("animation-name", "bot-wave");
    await expect(page.locator(".coin")).toHaveCSS("animation-name", "coin-spin");
    expect(await page.evaluate(() => localStorage.getItem("repohunt:motion"))).toBe("on");
  });

  test("button clicks play synthesized sound and the mute toggle silences it", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __oscStarts?: number };
      w.__oscStarts = 0;
      const param = {
        setValueAtTime() {},
        exponentialRampToValueAtTime() {},
      };
      const node = () => ({
        connect() {
          return this;
        },
        start() {
          w.__oscStarts = (w.__oscStarts ?? 0) + 1;
        },
        stop() {},
        frequency: param,
        gain: param,
        type: "sine",
      });
      class TestAudioContext {
        currentTime = 0;
        state: AudioContextState = "running";
        destination = node();
        createOscillator() {
          return node();
        }
        createGain() {
          return node();
        }
        resume() {
          return Promise.resolve();
        }
      }
      Object.defineProperty(window, "AudioContext", {
        configurable: true,
        value: TestAudioContext as unknown as typeof AudioContext,
      });
    });
    // Sound must work even when the OS asks for reduced motion.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const categories = page.getByRole("button", { name: "Categories" });
    await categories.click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __oscStarts: number }).__oscStarts)).toBeGreaterThan(0);

    await page.getByRole("button", { name: /Mute sound effects/i }).click();
    await expect(page.getByRole("button", { name: /Enable sound effects/i })).toBeVisible();
    const before = await page.evaluate(() => (window as unknown as { __oscStarts: number }).__oscStarts);
    await categories.click();
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => (window as unknown as { __oscStarts: number }).__oscStarts)).toBe(before);

    // Unmuting plays the switch-on chirp.
    await page.getByRole("button", { name: /Enable sound effects/i }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __oscStarts: number }).__oscStarts)).toBeGreaterThan(before);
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

  test("Aegis sits inside the slogan card and the coin leads the first mobile viewport", async ({ page }) => {
    await page.goto("/");
    const badges = (await page.locator(".hero-badges").boundingBox())!;
    const header = (await page.locator(".glass-header").boundingBox())!;
    // Badges sit below the sticky header pill with real breathing room.
    expect(badges.y - (header.y + header.height)).toBeGreaterThanOrEqual(10);

    // Aegis lives inside the slogan card on its own bounded runway.
    const speech = (await page.locator(".hero-say").boundingBox())!;
    expect(speech.x).toBeGreaterThanOrEqual(0);
    expect(speech.x + speech.width).toBeLessThanOrEqual(390);
    const art = page.locator(".hero-say .robot-art");
    await expect(art).toBeVisible();
    for (let i = 0; i < 3; i++) {
      const box = (await art.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x).toBeGreaterThanOrEqual(speech.x);
      expect(box.x + box.width).toBeLessThanOrEqual(speech.x + speech.width);
      expect(box.y).toBeGreaterThanOrEqual(speech.y - 4);
      expect(box.y + box.height).toBeLessThanOrEqual(speech.y + speech.height + 8);
      await page.waitForTimeout(250);
    }
    await expect(page.locator(".hero-say")).toContainText("HUNT");
    await expect(page.locator(".hero-say")).toContainText("Repo");
    await expect(page.locator(".bot-voice")).toHaveCount(0);

    // The old desktop coin tube is gone; the enlarged coin leads the compact orbit stage above the card.
    await expect(page.locator(".glass-tube")).toHaveCount(0);
    const coinStage = (await page.locator(".hero-coin").boundingBox())!;
    expect(coinStage.x).toBeGreaterThanOrEqual(0);
    expect(coinStage.x + coinStage.width).toBeLessThanOrEqual(390);
    expect(coinStage.y + coinStage.height).toBeLessThanOrEqual(844);
    const coinSize = await page.locator(".hero-coin .coin").evaluate((el) => (el as HTMLElement).offsetWidth);
    expect(coinSize).toBeGreaterThanOrEqual(88);
    const scene = (await page.locator(".hero-scene").boundingBox())!;
    expect(scene.y + scene.height).toBeLessThanOrEqual(speech.y + 10);
    await expect(page.locator('form[role="search"]')).toBeVisible();
    await expect(page.locator(".hero-copy a.btn-primary")).toBeVisible();

    // The whole hero copy, freshness line included, clears the fixed bottom dock on load.
    const dock = (await page.getByRole("navigation", { name: "Main" }).last().boundingBox())!;
    const copy = (await page.locator(".hero-copy").boundingBox())!;
    expect(copy.y + copy.height).toBeLessThanOrEqual(dock.y);
  });

  test("small 360x800 phone still fits the hero above the dock without sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    const dock = (await page.getByRole("navigation", { name: "Main" }).last().boundingBox())!;
    const copy = (await page.locator(".hero-copy").boundingBox())!;
    expect(copy.y + copy.height).toBeLessThanOrEqual(dock.y - 8);
    const header = (await page.locator(".glass-header").boundingBox())!;
    const badges = (await page.locator(".hero-badges").boundingBox())!;
    expect(badges.y - (header.y + header.height)).toBeGreaterThanOrEqual(10);
    const speech = (await page.locator(".hero-say").boundingBox())!;
    expect(speech.x).toBeGreaterThanOrEqual(0);
    expect(speech.x + speech.width).toBeLessThanOrEqual(360);
    const art = (await page.locator(".hero-say .robot-art").boundingBox())!;
    expect(art.x).toBeGreaterThanOrEqual(speech.x);
    expect(art.x + art.width).toBeLessThanOrEqual(speech.x + speech.width);
    // On a narrow phone the header brand collapses to its mark and every control stays inside the pill.
    const brand = (await page.locator(".glass-header a").first().boundingBox())!;
    const searchBtn = (await page.locator('.glass-header button[aria-label="Search repositories"]').boundingBox())!;
    const menuBtn = (await page.getByRole("button", { name: "Open menu" }).boundingBox())!;
    expect(brand.x + brand.width).toBeLessThanOrEqual(searchBtn.x - 8);
    expect(menuBtn.x + menuBtn.width).toBeLessThanOrEqual(header.x + header.width - 12);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("search dialog is on-screen and has a visible close button", async ({ page }) => {
    await page.goto("/");
    const trigger = page.locator('button[aria-label="Search repositories"]').first();
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Search repositories" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("combobox")).toBeFocused();

    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(844);

    const close = dialog.getByRole("button", { name: "Close search" });
    await expect(close).toBeVisible();
    await expect(dialog.locator("kbd")).toHaveCount(0);
    await expect(dialog.getByText(/^Esc$/i)).toHaveCount(0);
    const cb = (await close.boundingBox())!;
    expect(cb.width).toBeGreaterThanOrEqual(36);
    expect(cb.height).toBeGreaterThanOrEqual(36);
    expect(cb.x + cb.width).toBeLessThanOrEqual(390);

    await close.click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("no route overflows horizontally on 360px or 390px mobile viewports", async ({ page }) => {
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 800 });
      for (const route of ["/", "/explore", "/repos", "/repos/frontend", "/bookmarks", "/about"]) {
        await page.goto(route);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(1);
      }
    }
  });

  test("Scout guide opens on mobile with all cards and a visible close button", async ({ page }) => {
    await page.goto("/about");
    await page.getByRole("button", { name: "Ask Scout how RepoHunt works" }).click();
    const dialog = page.getByRole("dialog", { name: /how repoHunt helps you ship/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".guide-cards > li")).toHaveCount(5);
    await page.waitForTimeout(600); // let the fade-up entrance settle
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(845); // ±1px subpixel tolerance
    await dialog.getByRole("button", { name: "Close guide" }).click();
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("about scout guide", () => {
  test("Scout mascot explains RepoHunt in five cards and closes by X, Esc and backdrop", async ({ page }) => {
    await page.goto("/about");
    const trigger = page.getByRole("button", { name: "Ask Scout how RepoHunt works" });
    await expect(trigger.locator("svg.robot-art")).toBeVisible();
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: /how repoHunt helps you ship/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".guide-cards > li")).toHaveCount(5);
    for (const topic of [
      /Find repositories without the guesswork/i,
      /No Git or GitHub experience needed/i,
      /Copy or download in one tap/i,
      /Every kind of repository/i,
      /Check the facts before you trust/i,
    ]) {
      await expect(dialog).toContainText(topic);
    }

    const closeBtn = dialog.getByRole("button", { name: "Close guide" });
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(dialog).toHaveCount(0);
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
