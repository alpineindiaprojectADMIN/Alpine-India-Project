import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import { sample, instant } from "./fixtures/forecast.mjs";

const api = "https://api.open-meteo.com/**";
const tab = (page, name) => page.getByRole("tab", { name, exact: true }).click();
const button = (page, name) => page.getByRole("button", { name });
const axe = async (page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
};
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.route("https://**", (route) => route.abort());
  await page.clock.install({ time: new Date(instant) });
  await page.goto("/");
  await expect(button(page, "Load Gulmarg forecast")).toBeVisible();
});

test("Forecast is on demand and all seven days expand into 12 windows", async ({ page }) => {
  let requests = 0;
  await page.route(api, (route) => {
    requests++;
    return route.fulfill({ json: sample() });
  });
  await axe(page);
  expect(requests).toBe(0);
  await button(page, "Load Gulmarg forecast").click();
  await expect(page.getByText("82 cm", { exact: true })).toBeVisible();
  expect(requests).toBe(1);
  await button(page, /Show 48 h/).click();
  await expect(page.getByText("Past 72 h")).toBeVisible();
  const dates = page.locator("[aria-expanded]");
  await expect(dates).toHaveCount(7);
  for (let i = 0; i < 7; i++) {
    await dates.nth(i).click();
    await expect(page.getByText(/^\d\d–\d\d h$/)).toHaveCount(12);
    await expect(page.getByText("22–24 h")).toBeVisible();
    await expect(page.getByText("Sunshine 6h 00m · Daylight 10h 00m")).toBeVisible();
    await expect(page.getByText("Sunrise 07:30 · Sunset 17:30 IST")).toBeVisible();
    await expect(page.getByText("12 NW")).toHaveCount(12);
    if (i === 0) await axe(page);
  }
  await dates.last().click();
  await expect(page.getByText("22–24 h")).toHaveCount(0);
  await page.clock.fastForward(21 * 60 * 1000);
  await expect(page.getByText(/Forecast expired/)).toBeVisible();
  await expect(page.getByText("82 cm")).toHaveCount(0);
});

test("Cancelled requests cannot overwrite the next resort, failures can retry", async ({ page }) => {
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(api, async (route) => {
    const lat = new URL(route.request().url()).searchParams.get("latitude");
    if (lat === "34.054") {
      await wait;
      await route.fulfill({ json: sample() });
      return;
    }
    await route.fulfill({ json: sample() });
  });
  await button(page, "Load Gulmarg forecast").click();
  await button(page, "Change resort").click();
  await button(page, /Auli Uttarakhand/).click();
  release();
  await expect(page.getByText("82 cm")).toHaveCount(0);
  await button(page, "Load Auli forecast").click();
  await expect(page.getByText(/Could not verify the Auli/)).toBeVisible();
  await page.route(api, (route) => route.fulfill({ json: sample(30.536, 79.572) }));
  await button(page, "Load Auli forecast").click();
  await expect(page.getByText("82 cm", { exact: true })).toBeVisible();
  await tab(page, "Resorts");
  await button(page, /Solang Valley Himachal/).click();
  await expect(page.getByText("82 cm")).toHaveCount(0);
});

test("Favourites and real area maps reopen offline. Help stays simulated.", async ({ page, context }) => {
  await button(page, "Favourite Gulmarg").click();
  await tab(page, "Resorts");
  await expect(page.getByText("Preview ready offline")).toBeVisible();
  await button(page, "Favourite Auli").click();
  await button(page, /Auli Uttarakhand/).click();
  await context.setOffline(true);
  await page.close();
  const next = await context.newPage();
  await next.goto("/");
  await expect(next.getByText(/Offline · Resort preview/)).toBeVisible();
  await expect(button(next, "Load Auli forecast")).toBeDisabled();
  await tab(next, "Map");
  await expect(next.getByText("Auli Ropeway")).toBeVisible();
  await tab(next, "Resorts");
  await expect(button(next, "Remove Auli")).toBeVisible();
  await expect(button(next, "Remove Gulmarg")).toBeVisible();
  await button(next, "Remove Auli").click();
  await button(next, "Clear local data").click();
  await button(next, "Confirm clear").click();
  await next.reload();
  await expect(button(next, "Favourite Gulmarg")).toBeVisible();
  await button(next, "Help").click();
  await button(next, "Simulate dialler").click();
  await expect(next.getByText(/No call placed/)).toBeVisible();
  await axe(next);
});

test("Pistes and lifts use local coverage and accessible filters at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 675 });
  await tab(page, "Map");
  await axe(page);
  await button(page, /^Novice$/).click();
  await expect(page.getByText("Bunny Slopes", { exact: true })).toHaveCount(2);
  await expect(page.getByText("Groomer Run")).toHaveCount(0);
  await button(page, "List only").click();
  await button(page, /Bunny Slopes/)
    .first()
    .click();
  await expect(button(page, "View original map record")).toBeVisible();
  await button(page, "Show all").click();
  await tab(page, "Resorts");
  await axe(page);
  await page.getByText("Older snow remains", { exact: true }).click();
  await expect(page.getByText(/Correct\./)).toBeVisible();
  await button(page, /Solang Valley Himachal/).click();
  await tab(page, "Map");
  await expect(page.getByText(/Ropeway only/)).toBeVisible();
  await expect(button(page, /^Easy$/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("An invitation is only prepared on request and includes a specific resort and date", async ({
  page,
}) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      value: async (data) => (window.testInvite = data.text),
      configurable: true,
    });
  });
  await button(page, "Ride together").click();
  await expect(page.getByText(/Ride together at Gulmarg on Tue,? 29 Dec/)).toBeVisible();
  await button(page, /30 Dec/).click();
  await expect(page.getByText(/30 Dec 2026.*Reply here/)).toBeVisible();
  expect(await page.evaluate(() => window.testInvite)).toBeUndefined();
  await button(page, "Share invitation").click();
  expect(await page.evaluate(() => window.testInvite)).toMatch(/Gulmarg.*30 Dec 2026/);
  await button(page, "Close invitation").click();
  await expect(page.getByText(/Reply here/)).toHaveCount(0);
});

test("Blocked storage gives no false confirmation", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("blocked");
      },
    }),
  );
  await page.reload();
  await button(page, "Favourite Gulmarg").click();
  await expect(page.getByText(/session only/)).toBeVisible();
  await tab(page, "Map");
  await expect(page.getByText("Groomer Run")).toBeVisible();
});

test("Switch heights, compare sunshine and carry the right forecast into the map", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  let requests = 0;
  await page.route(api, (route) => {
    requests++;
    const upper = sample();
    upper.location_id = 1;
    upper.elevation = 3953;
    upper.hourly.snow_depth.fill(1.5);
    upper.hourly.sunshine_duration.fill(0);
    upper.hourly.temperature_2m.fill(-12);
    upper.hourly.snowfall[196] = 3;
    upper.hourly.snowfall[202] = 4;
    upper.daily.weather_code.fill(71);
    return route.fulfill({ json: [sample(), upper] });
  });
  await button(page, "Load Gulmarg forecast").click();
  await expect(page.getByText("2,650 m · IST")).toBeVisible();
  await expect(page.getByText(/Both heights share/)).toBeVisible();
  await page.locator("[aria-expanded]").first().click();
  await expect(page.getByText(/Sunshine 6h 00m · Daylight 10h/)).toBeVisible();
  await expect(page.locator("[aria-expanded]").first()).toHaveAccessibleDescription(
    /Partly cloudy.*Sunshine 6h 00m/,
  );
  await button(page, /Upper lift/).click();
  await expect(page.getByText("3,953 m · IST")).toBeVisible();
  await expect(page.getByText(/Sunshine 0m · Daylight 10h/)).toBeVisible();
  await expect(page.getByText("150 cm", { exact: true })).toBeVisible();
  await expect(page.getByText(/29 Dec · Snow/)).toBeVisible();
  await button(page, "Later days").click();
  await expect(page.locator("[aria-expanded]").last()).toBeInViewport();
  await button(page, "Earlier days").click();
  await expect(page.locator("[aria-expanded]").first()).toBeInViewport();
  await axe(page);
  await tab(page, "Map");
  await expect(page.getByText(/Upper lift · 3,953 m/)).toBeVisible();
  await button(page, /^6 h$/).click();
  await expect(page.getByText("3 cm", { exact: true })).toBeVisible();
  await button(page, /^12 h$/).click();
  await expect(page.getByText("7 cm", { exact: true })).toBeVisible();
  await tab(page, "Resorts");
  await expect(page.getByText("150 cm depth")).toBeVisible();
  await tab(page, "Forecast");
  await expect(page.getByText("3,953 m · IST")).toBeVisible();
  await button(page, /^Resort 2,650/).click();
  await expect(page.getByText("2,650 m · IST")).toBeVisible();
  expect(requests).toBe(1);
  await page.clock.fastForward(21 * 60 * 1000);
  await tab(page, "Resorts");
  await expect(page.getByText(/cm depth/)).toHaveCount(0);
});
