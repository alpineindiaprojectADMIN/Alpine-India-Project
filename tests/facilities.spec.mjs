import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { facilities } from "../content/facilities.mjs";
import { places } from "../content/guide.mjs";
import { facilityRow } from "../tools/facilities.mjs";

const report = {
  status: "Open", issued: "2026-12-29T08:00+05:30", expires: "2026-12-29T10:00+05:30",
  url: "https://example.org/notice",
};
const fixture = (notice) => facilityRow({ name: "Test lift", source: ["Operator", "https://example.org/"], notice });

test("Reject invalid facility states, issuers and date windows", () => {
  for (const change of [
    { status: "Safe" }, { url: "https://another.example.org" }, { expires: report.issued },
    { issued: "2026-12-29T09:00Z" }, { expires: "2026-12-30T09:00+05:30" },
  ]) expect(() => fixture({ ...report, ...change })).toThrow();
  expect(fixture(report)).toContain("Unconfirmed");
});

test("Every destination has a sourced facilities panel reachable without a forecast request", async ({ page }) => {
  const calls = [];
  await page.route("https://**", (route) => {
    if (route.request().url().includes("open-meteo")) calls.push(route.request().url());
    return route.abort();
  });
  await page.goto("/explore.html");
  for (const { id } of places) {
    await expect(page.locator(`#${id} [href="/conditions.html#facilities-${id}"]`)).toHaveCount(1);
  }
  await page.getByRole("link", { name: "Auli facilities and status" }).click();
  await expect(page.locator("#facilities-auli")).toHaveJSProperty("open", true);
  for (const { id } of places) {
    const panel = page.locator("#facilities-" + id);
    await expect(panel.locator("li")).toHaveCount(facilities[id].length);
    await expect(panel.locator("li a:first-of-type")).toHaveCount(facilities[id].length);
    await panel.evaluate((el) => { el.open = true; });
  }
  await page.setViewportSize({ width: 320, height: 850 });
  expect(await page.locator("html").evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(320);
  const result = await new AxeBuilder({ page }).include("#facilities")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
  expect(calls).toEqual([]);
});

test("Only dated operator reports count, and expiry restores unconfirmed status", async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
  await page.clock.install({ time: new Date("2026-12-29T02:28:00Z") });
  await page.clock.pauseAt(new Date("2026-12-29T02:29:00Z"));
  const html = readFileSync("conditions.html", "utf8").replace(
    /(<details id="facilities-gulmarg">[\s\S]*?<ul>)[\s\S]*?<\/ul>/,
    "$1" + fixture(report) + fixture({ ...report, status: "Closed" }) + fixture() + "</ul>",
  );
  await page.route("**/conditions.html", (route) => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("/conditions.html#facilities-gulmarg");
  const panel = page.locator("#facilities-gulmarg");
  const states = panel.locator(".facility-state");
  await expect(states.first()).toHaveText("Unconfirmed");
  await page.clock.fastForward(60000);
  await expect(states).toHaveText(["Open", "Closed", "Unconfirmed"]);
  await expect(panel.locator(".facility-notice").first()).toBeVisible();
  await expect(panel.locator("summary")).toContainText("1 open · 1 closed · 1 unconfirmed");
  await page.clock.fastForward(7200000);
  await expect(states.first()).toHaveText("Unconfirmed");
  await expect(panel.locator(".facility-notice").first()).toBeHidden();
  await expect(panel.locator("summary")).toContainText("Status unconfirmed");
});
