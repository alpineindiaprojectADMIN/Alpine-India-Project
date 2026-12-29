import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readdirSync } from "node:fs";
import { published, sync } from "../tools/public.mjs";
import { supportActions } from "../tools/foundation.mjs";
import { site } from "../content/site.mjs";
import { analytics } from "../content/analytics.mjs";
import { places, institutes, opportunities, sources } from "../content/guide.mjs";

test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
});

for (const file of readdirSync(".").filter((f) => f.endsWith(".html"))) {
  test("Routes, keyboard targets, headings, accessible layout · " + file, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("/" + file);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://alpineindiaproject.com/" + (file === "index.html" ? "" : file),
    );
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /.+/);
    if (file === "explore.html") await page.locator("summary").first().click();
    const support = page.locator("header").getByRole("link", { name: "Support AIP" });
    await expect(support).toHaveAttribute("href", "/transparency.html#support");
    for (const width of [320, 366, 390, 466, 541, 768, 781, 961, 1024, 1261, 1440]) {
      await page.setViewportSize({ width, height: 830 });
      await expect(support).toBeInViewport({ ratio: 1 });
      expect(
        await page.locator("html").evaluate((el) => el.scrollWidth),
        file + " " + width,
      ).toBeLessThanOrEqual(width);
      expect(
        await page.locator(".site-header").evaluate((el) => el.offsetHeight),
        file + " " + width,
      ).toBeLessThan(88);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(result.violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary])).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("Directory supports deep links, combined filters and empty recovery", async ({ page }) => {
  await page.goto("/explore.html#gulmarg");
  await expect(page.locator("#gulmarg details")).toHaveJSProperty("open", true);
  await page.getByLabel("Region").selectOption("Jammu and Kashmir");
  await page.getByLabel("Equipment rental").check();
  await expect(page.locator(".item:visible")).toHaveCount(1);
  await page.getByLabel("Search destinations").fill("Solang");
  await expect(page.getByRole("status")).toContainText("No matches");
  await page.getByText("Clear filters").click();
  await expect(page.locator(".item:visible")).toHaveCount(places.length);
  await page.goto("/training.html");
  await page.getByLabel("Search institutes").fill("Solang");
  await expect(page.locator(".item:visible")).toHaveCount(1);
});
test("Roadmap intersects all filters and opens a private suggestion", async ({ page }) => {
  await page.goto("/roadmap.html");
  await page.getByLabel("Category").selectOption("Equipment");
  await page.getByLabel("Initiative").selectOption("Access");
  await page.getByRole("combobox", { name: "Status", exact: true }).selectOption("Suggested");
  await page.getByLabel("Search ideas").fill("rentals");
  await expect(page.locator(".item:visible")).toHaveCount(1);
  await page.getByRole("link", { name: "Suggest an improvement" }).click();
  await expect(page.locator('[name="title"]')).toHaveValue("Suggestion for rental");
});

test("Idea validation, optional consent and safe local draft fallback", async ({ page }) => {
  await page.goto("/ideas.html");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  const submit = page.getByRole("button", { name: "Prepare draft" });
  await submit.click();
  await expect(page.locator("#review")).toBeHidden();
  const fill = (key, v) => page.locator('[name="' + key + '"]').fill(v);
  await fill("title", "   ");
  await fill("problem", "<script>untrusted</script> &bcc=extra");
  await fill("suggestion", "Add dates");
  await fill("benefit", "New learners");
  await page.getByLabel("Category").selectOption("Training");
  await submit.click();
  await expect(page.locator("#review")).toBeHidden();
  await fill("title", "Calendar");
  await fill("email", "invalid");
  await submit.click();
  await expect(page.locator("#review")).toBeHidden();
  await fill("email", "");
  await submit.click();
  const url = new URL(await page.locator("#compose").getAttribute("href"));
  expect([...url.searchParams.keys()]).toEqual(["subject", "body"]);
  expect(url.searchParams.get("body")).toContain("allowed: No");
  await expect(page.locator("#notice")).toContainText("Nothing has been sent");
  await expect(page.locator("#review script")).toHaveCount(0);
  await page.locator("#copy").click();
  await expect(page.locator("#notice")).toContainText("manually");
  await page.getByRole("checkbox").check();
  await expect(page.locator("#review")).toBeHidden();
  await fill("suggestion", "अ".repeat(440));
  await submit.click();
  await expect(page.locator("#compose")).toBeHidden();
  await expect(page.locator("#draft")).toHaveValue(/allowed: Yes/);
  expect(requests).toEqual([]);
});
test("Calendar uses India dates and hides old homepage entries", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-16T18:31:00Z"));
  await page.goto("/opportunities.html");
  await expect(page.locator(".timing").first()).toHaveText("Expired");
  await expect(page.locator(".timing").nth(1)).toHaveText("Recheck notice");
  await page.locator("[data-start]").nth(1).evaluate((node) => { node.dataset.checked = "2027-01-17"; });
  await page.evaluate(() => globalThis.dispatchEvent(new Event("pageshow")));
  await expect(page.locator(".timing").nth(1)).toHaveText("Upcoming");
  await page.clock.setFixedTime(new Date("2027-02-09T00:00:00Z"));
  await page.reload();
  await page.locator("[data-start]").nth(1).evaluate((node) => { node.dataset.checked = "2027-02-09"; });
  await page.evaluate(() => globalThis.dispatchEvent(new Event("pageshow")));
  await expect(page.locator(".timing").nth(1)).toHaveText("Within scheduled dates");
  await page.goto("/");
  await expect(page.locator(".empty")).toBeVisible();
});
test("Keyboard menu closes on Escape, no-script version keeps routes and listings", async ({
  browser,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".menu-toggle").click();
  await page.keyboard.press("Tab");
  await expect(page.locator("nav a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".menu-toggle")).toBeFocused();
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 850 } });
  await plain.route("https://**", (route) => route.abort());
  await plain.goto(new URL("/explore.html", page.url()).href);
  await expect(plain.locator("nav")).toBeVisible();
  await expect(plain.locator(".item:visible")).toHaveCount(places.length);
  await plain.close();
});
test("Approved projection rejects private fields and unlabelled status sync", () => {
  const item = {
    id: "course",
    title: "Courses",
    approved: true,
    status: "Suggested",
    category: "Training",
    initiative: "Academy",
    progress: "Review dates",
    issue: 5,
  };
  const hidden = { ...item, approved: false };
  const input = [hidden, { ...item, contact: "hidden", body: "hidden", author: "hidden" }];
  const projection = { ...item };
  delete projection.approved;
  expect(published(input)).toEqual([projection]);
  expect(() => published([{ ...item, title: "<script>" }])).toThrow();
  expect(() => sync(input, new Map())).toThrow();
  expect(published(sync(input, new Map([[5, ["publishable", "roadmap:Exploring"]]])))).toEqual([
    { ...projection, status: "Exploring" },
  ]);
});
test("Listing evidence and date ranges are present", () => {
  for (const item of [...places, ...opportunities, ...institutes]) {
    expect(item.sources.length).toBeGreaterThan(0);
    for (const key of item.sources) expect(sources[key][1]).toMatch(/^https:/);
    expect(Date.parse(item.checked)).toBeTruthy();
  }
  for (const item of opportunities)
    expect(Date.parse(item.start)).toBeLessThanOrEqual(Date.parse(item.end));
});

test("The private draft can be copied, cleared and never submitted as a page request", async ({ page }) => {
  await page.goto("/ideas.html");
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          globalThis.copied = text;
        },
      },
    }),
  );
  for (const [name, value] of Object.entries({
    title: "First trip",
    problem: "Bus",
    suggestion: "Link timetables",
    benefit: "Visitors",
  })) {
    await page.locator('[name="' + name + '"]').fill(value);
  }
  await page.getByLabel("Category").selectOption("Destinations");
  await page.getByText("Prepare draft").click();
  await page.getByText("Copy draft").click();
  await expect(page.locator("#notice")).toContainText("Copied");
  expect(await page.evaluate(() => globalThis.copied)).toContain("Link timetables");
  await page.locator('[name="title"]').fill("New draft");
  await expect(page.locator("#draft")).toHaveValue("");
  await expect(page.locator("#compose")).toHaveAttribute("href", "mailto:contactus@alpineindiaproject.com");
  await page.evaluate(() => (globalThis.document.querySelector('[name="website"]').value = "bot"));
  await page.getByText("Prepare draft").click();
  await expect(page.locator("#notice")).toContainText("Couldn’t prepare");
  await expect(page.locator("#review")).toBeHidden();
  expect(new URL(page.url()).search).toBe("");
});

test("The support section offers the configured coffee option and a way to volunteer", async ({ page }) => {
  await page.goto("/community.html");
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", /^mailto:/);
  await page.goto("/transparency.html");
  const payments = page.locator('a[href*="buymeacoffee"]');
  await expect(payments).toHaveCount(site.supportVerified ? 1 : 0);
  if (site.supportVerified) await expect(payments).toHaveAttribute("href", site.support);
  else await expect(page.getByRole("button", { name: "Buy me a coffee" })).toBeDisabled();
  const help = page.getByRole("link", { name: "Other ways to help" });
  await help.click();
  await expect(page).toHaveURL(/community\.html#join$/);
  await expect(page.locator("#join")).toBeInViewport();
});

test("Unavailable coffee payments offer an explanation without an external link", async ({ page }) => {
  await page.setContent(supportActions(false));
  await expect(page.locator('a[href*="buymeacoffee"]')).toHaveCount(0);
  const coffee = page.getByRole("button", { name: "Buy me a coffee" });
  await expect(coffee).toBeDisabled();
  await expect(coffee).toHaveAccessibleDescription(/currently unavailable/);
});

test("The enabled coffee button links directly to the approved AIP profile", async ({ page }) => {
  await page.setContent(supportActions(true));
  const coffee = page.getByRole("link", { name: "Buy me a coffee" });
  await expect(coffee).toHaveAttribute("href", "https://buymeacoffee.com/alpineindiaproject");
  await expect(page.locator("#coffee-status")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(coffee).toBeFocused();
});

test("Support AIP opens the coffee profile only after the visitor activates the button", async ({ page }) => {
  const profile = "https://buymeacoffee.com/alpineindiaproject";
  await page.route(profile, (route) => route.fulfill({ contentType: "text/plain", body: "Profile" }));
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/");
    await page.locator("header").getByRole("link", { name: "Support AIP" }).click();
    await expect(page).toHaveURL(/transparency\.html#support$/);
    const coffee = page.locator("#support").getByRole("link", { name: "Buy me a coffee" });
    await expect(coffee).toHaveAttribute("href", profile);
    await expect(page.locator("#coffee-status")).toHaveCount(0);
    if (width === 320) await coffee.click();
    else await coffee.press("Enter");
    await expect(page).toHaveURL(profile);
  }
});

test("Browser policy permits a simulated traffic report and excludes drafts and pledges", async ({ page }) => {
  const beacon = "https://static.cloudflareinsights.com/beacon.min.js";
  const endpoint = "https://cloudflareinsights.com/cdn-cgi/rum";
  const calls = [];
  await page.route(beacon, (route) => {
    calls.push("script");
    return route.fulfill({
      contentType: "text/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: `navigator.sendBeacon("${endpoint}", "test")`,
    });
  });
  await page.route(endpoint, (route) => {
    calls.push(route.request().method());
    return route.fulfill({ status: 204 });
  });
  await page.goto("/");
  const link = page.getByRole("link", { name: "Website analytics" });
  if (analytics.cloudflareSiteToken) {
    await expect.poll(() => calls).toEqual(["script", "POST"]);
    await link.click();
    await expect(page.locator("#analytics")).toBeInViewport();
    await expect.poll(() => calls).toEqual(["script", "POST", "script", "POST"]);
  } else {
    await expect(link).toHaveCount(0);
    expect(calls).toEqual([]);
  }
  calls.length = 0;
  await page.goto("/ideas.html");
  await page.goto("/respect-the-mountains.html#pledge");
  expect(calls).toEqual([]);
});
