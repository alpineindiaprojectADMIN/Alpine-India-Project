import { test, expect } from "@playwright/test";
import { winterSources } from "../content/stewardship.mjs";

const guide = "/respect-the-mountains.html";

test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
});

test("The home guide connects the original sources, Academy, trip plan and cleanup proposal", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Read the mountain guide" }).click();
  await expect(page).toHaveURL(guide);
  const links = await page.locator("main a").evaluateAll((items) => items.map((a) => a.getAttribute("href")));
  expect(links).toEqual(expect.arrayContaining([
    ...Object.values(winterSources), "/conditions.html#checklist", "/roadmap.html#cleanup",
  ]));
  await page.getByRole("link", { name: "Watch the lessons" }).click();
  await expect(page).toHaveURL("/academy.html#stewardship");
  await expect(page.locator("#stewardship li")).toHaveCount(2);
  const quiz = page.getByRole("group", { name: /orange/ });
  await quiz.getByLabel("Under the snow").check();
  await expect(quiz.getByRole("status")).toContainText("Try again.");
  await quiz.getByLabel("In your waste bag to take home").check();
  await expect(quiz.getByRole("status")).toContainText("Correct. Food scraps");
  await page.locator("#stewardship").getByRole("link", { name: /Mountain Pledge/ }).click();
  await expect(page).toHaveURL(guide);
});

test("Pledging and starting over work by keyboard with no storage or network requests", async ({ page }) => {
  await page.goto(guide + "#pledge");
  const requests = [];
  page.on("request", (request) => requests.push(request.url()));
  const boxes = page.locator("#pledge input");
  const take = page.getByRole("button", { name: "Take the pledge" });
  const reset = page.getByRole("button", { name: "Start over" });
  await expect(boxes).toHaveCount(5);
  await boxes.first().focus();
  for (let index = 0; index < 5; index++) {
    await expect(take).toBeDisabled();
    await expect(boxes.nth(index)).toBeFocused();
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
  }
  await expect(take).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#pledge-status")).toContainText("Pledge taken");
  await expect(reset).toBeFocused();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  await page.keyboard.press("Enter");
  await expect(boxes.first()).toBeFocused();
  await expect(page.locator("#pledge input:checked")).toHaveCount(0);
  await expect(take).toBeDisabled();
  expect(requests).toEqual([]);
});

test("The guide, pledge checklist and video links work without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.route("https://**", (route) => route.abort());
  await page.goto(guide);
  await page.getByRole("link", { name: "Take the Mountain Pledge" }).click();
  await expect(page.locator("#pledge-controls")).toBeHidden();
  await page.getByLabel(/food scraps/).check();
  await expect(page.getByLabel(/food scraps/)).toBeChecked();
  await page.getByRole("link", { name: "Watch the lessons" }).click();
  await expect(page.locator("#stewardship li a")).toHaveCount(2);
  await page.close();
});
