import { test, expect } from "@playwright/test";
import { conditions, tracks } from "../content/mountain.mjs";

test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
});

test("Academy has ten distinct lessons with no embedded players or preloading", async ({ page }) => {
  const providers = [];
  page.on("request", (request) => {
    if (/youtube|ytimg|avalanche\.ca/.test(request.url())) providers.push(request.url());
  });
  await page.goto("/");
  await page.locator("main").getByRole("link", { name: "AIP Academy" }).click();
  await expect(page).toHaveURL(/academy\.html$/);
  await expect(page.locator("iframe, video")).toHaveCount(0);
  const ids = tracks.flatMap((track) => track.videos.map(([id]) => id));
  expect(new Set(ids).size).toBe(10);
  const links = page.locator(".track li a");
  await expect(links).toHaveCount(10);
  for (const [index, code] of ids.entries()) {
    await expect(links.nth(index)).toHaveAttribute("href", "https://www.youtube.com/watch?v=" + code);
    await expect(links.nth(index)).toHaveAttribute("rel", "noopener noreferrer");
  }
  await page.locator("#avalanche summary").click();
  await expect(page.locator("#avalanche details p")).toBeVisible();
  expect(providers).toEqual([]);
});

test("Watched lessons are local, opt-in, restorable and erasable", async ({ page }) => {
  await page.goto("/academy.html");
  const watched = page.locator("[data-video]");
  const saved = () => page.evaluate(() => localStorage.getItem("aip.academy.v1"));
  await watched.first().check();
  await expect(page.locator("#progress-text")).toHaveText("1 of 10 watched");
  expect(await saved()).toBeNull();
  await page.reload();
  await expect(watched.first()).not.toBeChecked();
  await page.getByLabel("Save on this device").check();
  await watched.last().check();
  expect(JSON.parse(await saved())).toEqual([await watched.last().getAttribute("data-video")]);
  await page.reload();
  await expect(watched.last()).toBeChecked();
  await page.getByLabel("Save on this device").uncheck();
  expect(await saved()).toBeNull();
  await page.getByLabel("Save on this device").check();
  await page.getByRole("button", { name: "Clear progress" }).click();
  expect(await saved()).toBeNull();
  await expect(page.locator("progress")).toHaveJSProperty("value", 0);
  await expect(page.locator("#remember")).not.toBeChecked();
});

test("Blocked storage never prevents viewing lessons or using session progress", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(globalThis, "localStorage", { get() { throw new Error("disabled"); } });
  });
  await page.goto("/academy.html");
  await page.locator("#remember").click();
  await expect(page.locator("#save-note")).toContainText("Storage unavailable");
  await page.locator("[data-video]").first().check();
  await expect(page.locator("#progress-text")).toHaveText("1 of 10 watched");
  await expect(page.locator(".track li a").first()).toBeVisible();
});

test("The Academy quiz explains both answers and never records responses", async ({ page }) => {
  await page.goto("/academy.html#review-lessons");
  const question = page.locator(".review-question").first();
  await question.getByLabel("The map alone").check();
  await expect(question.getByRole("status")).toContainText("Try again.");
  await question.getByLabel("The local operator or patrol").check();
  await expect(question.getByRole("status")).toContainText("Correct.");
  expect(await page.evaluate(() => globalThis.localStorage.length)).toBe(0);
});

test("Mountain day offers original sources, a dial link and a printable checklist", async ({ page }) => {
  await page.goto("/");
  await page.locator("main").getByRole("link", { name: "Weather and warnings" }).click();
  await expect(page).toHaveURL(/conditions\.html$/);
  await expect(page.locator(".emergency a")).toHaveAttribute("href", "tel:112");
  await expect(page.locator(".emergency")).toContainText("AIP cannot send help");
  const hrefs = await page.locator("main a").evaluateAll((links) => links.map((a) => a.href));
  expect(hrefs).toEqual(expect.arrayContaining(Object.values(conditions)));
  await expect(page.locator(".region-links a")).toHaveCount(3);
  await expect(page.locator("#bulletins")).toContainText("validity window");
  await page.locator(".day-list input").first().check();
  await page.evaluate(() => { globalThis.print = () => { globalThis.printRequested = true; }; });
  await page.locator("#print-day").click();
  expect(await page.evaluate(() => globalThis.printRequested)).toBe(true);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#checklist")).toBeVisible();
  await expect(page.locator(".emergency")).toBeVisible();
  await expect(page.locator("#weather")).toBeHidden();
  await expect(page.locator(".trip-notes")).toBeVisible();
  await expect(page.locator(".day-list input").first()).toBeChecked();
});

test("Core lessons, warnings and phone number work without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.route("https://**", (route) => route.abort());
  await page.goto("/academy.html#skiing");
  await expect(page.locator(".study-tools")).toBeHidden();
  await expect(page.locator("#skiing li a")).toHaveCount(3);
  await page.locator(".review-question summary").first().click();
  await expect(page.locator(".review-question details").first()).toContainText("The local operator or patrol");
  await page.goto("/conditions.html");
  await expect(page.locator("#bulletins a").first()).toBeVisible();
  await expect(page.locator('[href="tel:112"]')).toBeVisible();
  await expect(page.locator("#print-day")).toBeHidden();
  await page.close();
});
