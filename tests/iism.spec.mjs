import { test, expect } from "@playwright/test";
import { sources, iismGuide } from "../content/guide.mjs";

test.use({ reducedMotion: "reduce" });
test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
});

test("Gulmarg course pages agree on the age 25 fee boundary", async ({ page }) => {
  for (const path of ["explore", "opportunities", "training", "iism-course"]) {
    await page.goto("/" + path + ".html");
    const main = page.locator("main");
    await expect(main).toContainText("₹10,000 up to age 25");
    await expect(main).toContainText("₹20,000 above 25");
    await expect(main).not.toContainText(/under 25|25 or over/i);
  }
});

test("IISM guide separates evidence, estimates and alumni accounts without JavaScript", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 760 } });
  try {
    await page.route("https://**", (route) => route.abort());
    await page.goto("/iism-course.html");
    await expect(page.locator("#booking")).toContainText("JPEG, JPG or PNG images, each no larger than 500 KB");
    await expect(page.locator("#booking")).not.toContainText(/1 MB|PDF/);
    await expect(page.locator("#living")).toContainText("7–9 am and 8–10 pm");
    await expect(page.locator("#summary .eyebrow")).toHaveText("Official information");
    await expect(page.locator("#day .eyebrow")).toHaveText("Alumni experience");
    await expect(page.locator("#costs .eyebrow")).toHaveText("Planning estimates");
    await expect(page.locator("#apply .actions .btn")).toHaveAttribute("href", sources.register[1]);
    for (const key of iismGuide.sources) {
      await expect(page.locator('#apply .evidence a[href="' + sources[key][1] + '"]')).toHaveCount(1);
    }
    await page.locator('.jump a[href="#packing"]').press("Enter");
    await expect(page.locator("#packing h2")).toBeInViewport();
    const item = page.getByRole("checkbox", { name: "Warm base layers" });
    await item.press("Space");
    await expect(item).toBeChecked();
  } finally {
    await page.close();
  }
});
