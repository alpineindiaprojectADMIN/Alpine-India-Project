import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  // External font servers should not determine whether an offline preview works.
  await page.route("https://**", (route) => route.abort());
  await page.goto("/");
});

for (const width of [320, 390, 780, 781, 1440]) {
  test("Layout and navigation at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    const toggle = page.getByRole("button", { name: "Toggle navigation" });
    const nav = page.locator("#main-nav");
    expect(await page.locator("html").evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(width);
    if (width <= 780) {
      await expect(nav).toBeHidden();
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
    } else {
      await expect(toggle).toBeHidden();
    }
    await expect(nav).toBeVisible();
    await nav.getByRole("link", { name: "Explore" }).click();
    await expect(page).toHaveURL(/explore[.]html$/);
    if (width <= 780) {
      await expect(nav).toBeHidden();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await toggle.click();
      await page.setViewportSize({ width: 1100, height: 850 });
      await expect(page.locator(".menu-toggle")).toHaveAttribute("aria-expanded", "false");
    }
  });
}

test("Homepage loads media, styles, contact links and scroll navigation", async ({ page }) => {
  await expect(page).toHaveTitle(/Skiing and snowboarding in India .* Alpine India Project/);
  await expect(page.locator(".site-header")).toHaveCSS("position", "fixed");
  await expect(page.locator("img")).toHaveCount(2);
  for (const image of await page.locator("img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
  }
  const video = page.locator("video");
  await expect(video).toHaveAttribute("poster", /\.jpg$/);
  await expect(video.locator("source")).toHaveAttribute("src", /\.mp4$/);
  await expect(page.getByRole("link", { name: "Email" })).toHaveAttribute(
    "href",
    "mailto:contactus@alpineindiaproject.com",
  );
  await expect(page.locator("footer").getByRole("link", { name: "Support AIP" })).toHaveAttribute(
    "href",
    "/transparency.html#support",
  );
  await page.getByRole("link", { name: "Start here" }).click();
  await expect(page).toHaveURL(/#mission$/);
});

for (const width of [390, 1440]) {
  test("Automated WCAG A and AA checks at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    if (width === 390) await page.locator(".menu-toggle").click();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(" "))])).toEqual([]);
  });
}

test("Reduced motion keeps the hero still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator(".hero-video")).toHaveJSProperty("paused", true);
  await expect(page.locator(".hero-scroll-arrow")).toHaveCSS("animation-name", "none");
});

test("Header support link opens the support section without opening payments", async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/learn.html");
    const support = page.locator("header").getByRole("link", { name: "Support AIP" });
    await support.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/transparency\.html#support$/);
    const heading = page.getByRole("heading", { name: "Supporting AIP" });
    await expect(heading).toBeInViewport();
    expect((await heading.boundingBox()).y).toBeGreaterThanOrEqual(
      (await page.locator(".site-header").boundingBox()).height,
    );
  }
});
