import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const baseURL = process.env.SCREENSHOT_BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ headless: true });
await mkdir("assets", { recursive: true });

async function capture({ name, path = "/", theme = "light", viewport, mobile = false, guide = false }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  await context.addInitScript((value) => {
    localStorage.setItem("repohunt:theme", value);
    localStorage.setItem("repohunt:motion", "off");
  }, theme);

  const page = await context.newPage();
  await page.goto(new URL(path, baseURL).toString(), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  if (guide) {
    await page.getByRole("button", { name: "Ask Scout how RepoHunt works" }).click();
    await page.getByRole("dialog", { name: "How RepoHunt helps you ship" }).waitFor();
  } else {
    await page.waitForTimeout(1200);
  }

  await page.screenshot({ path: `assets/${name}`, type: "jpeg", quality: 92, animations: "disabled" });
  await context.close();
  process.stdout.write(`Captured assets/${name}\n`);
}

try {
  await capture({ name: "hero-light.jpg", viewport: { width: 1440, height: 900 } });
  await capture({ name: "hero-dark.jpg", theme: "dark", viewport: { width: 1440, height: 900 } });
  await capture({ name: "hero-mobile-light.jpg", viewport: { width: 390, height: 844 }, mobile: true });
  await capture({
    name: "about-guide-light.jpg",
    path: "/about",
    viewport: { width: 1440, height: 1000 },
    guide: true,
  });
} finally {
  await browser.close();
}
