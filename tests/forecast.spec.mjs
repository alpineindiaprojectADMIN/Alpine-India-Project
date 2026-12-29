import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const api = "https://api.open-meteo.com/v1/forecast?*";
const hour = 3600000;
const day = Date.UTC(2026, 11, 22);
const cutoff = 7 * 24 + 22;
const range = (count, fn) => Array.from({ length: count }, (_, i) => fn(i));
const repeat = (count, n) => Array(count).fill(n);

// Synthetic India-local series. The test clock starts at 22:40 IST.
function sample() {
  return {
    latitude: 34.06, longitude: 74.36, elevation: 2672, utc_offset_seconds: 19800,
    hourly_units: {
      time: "iso8601", temperature_2m: "°C", apparent_temperature: "°C", wind_speed_10m: "km/h",
      wind_gusts_10m: "km/h", snowfall: "cm", visibility: "m", snow_depth: "m",
    },
    daily_units: {
      time: "iso8601", temperature_2m_min: "°C", temperature_2m_max: "°C",
      snowfall_sum: "cm", wind_gusts_10m_max: "km/h",
    },
    hourly: {
      time: range(336, (i) => new Date(day + i * hour).toISOString().slice(0, 16)),
      temperature_2m: repeat(336, -5), apparent_temperature: repeat(336, -10),
      wind_speed_10m: repeat(336, 12), wind_gusts_10m: repeat(336, 21),
      snowfall: repeat(336, 0), visibility: repeat(336, 2500), snow_depth: repeat(336, 0.98),
    },
    daily: {
      time: range(14, (i) => new Date(day + i * 24 * hour).toISOString().slice(0, 10)),
      temperature_2m_min: repeat(14, -8), temperature_2m_max: repeat(14, 1),
      snowfall_sum: repeat(14, 3), wind_gusts_10m_max: repeat(14, 38),
    },
  };
}

test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
  await page.clock.install({ time: new Date("2026-12-29T17:09:30Z") });
  await page.clock.pauseAt(new Date("2026-12-29T17:10:00Z"));
});

test("Explore selects a reviewed point and only a user request contacts Open-Meteo", async ({ page }) => {
  const calls = [];
  await page.route(api, async (route) => {
    const request = route.request();
    calls.push(request);
    const data = sample();
    Object.assign(data, { latitude: 30.545, longitude: 79.518, elevation: 2525 });
    await route.fulfill({ json: data });
  });
  await page.goto("/explore.html");
  await page.getByRole("link", { name: "Auli forecast" }).click();
  await expect(page.locator("#forecast-place")).toHaveValue("auli");
  expect(calls).toHaveLength(0);
  await page.locator("#forecast-load").press("Enter");
  await expect(page.locator("#forecast-name")).toHaveText("Auli · 2525 m");
  await expect(page.locator("#forecast-facilities")).toHaveAttribute("href", "#facilities-auli");
  expect(calls).toHaveLength(1);
  const request = calls[0];
  const params = new URL(request.url()).searchParams;
  expect([params.get("latitude"), params.get("longitude")]).toEqual(["30.536", "79.572"]);
  expect(params.get("timezone")).toBe("Asia/Kolkata");
  expect(params.get("forecast_days")).toBe("7");
  expect(params.get("past_days")).toBe("7");
  expect(params.get("hourly").split(",")).toContain("snow_depth");
  expect(request.headers().referer).toBeUndefined();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  await page.locator("#forecast-place").selectOption("solang");
  await expect(page.locator("#forecast-result")).toBeHidden();
  expect(calls).toHaveLength(1);
});

test("Shows IST across midnight, distinguishes unknown, trace and zero, and expires on the hour", async ({ page }) => {
  const data = sample();
  data.hourly.snowfall[cutoff + 1] = null;
  data.hourly.snowfall[cutoff + 3] = 0.02;
  data.daily.snowfall_sum[8] = null;
  await page.route(api, (route) => route.fulfill({ json: data }));
  await page.goto("/conditions.html?place=unknown#forecast");
  await page.locator("#forecast-load").click();
  await expect(page.locator("#forecast-hour")).toContainText("29 Dec 23:00 IST");
  await expect(page.locator("#forecast-stamp")).toContainText("29 Dec 22:40 IST");
  await expect(page.locator("#forecast-visibility")).toHaveText("2.5 km");
  await expect(page.locator("#forecast-snow")).toHaveText("—");
  await expect(page.locator("#forecast-next-day")).toHaveText("—");
  await expect(page.locator("#forecast-past-day")).toHaveText("0 cm");
  await expect(page.locator("#forecast-last")).toHaveText("None in the last 7 days");
  const rows = page.locator("#forecast-hours tr");
  await expect(rows).toHaveCount(6);
  await expect(rows.nth(1).locator("th")).toHaveText("30 Dec 00:00");
  await expect(rows.nth(1).locator("td").last()).toHaveText("0");
  await expect(rows.nth(2).locator("td").last()).toHaveText("<0.1");
  await expect(page.locator("#forecast-days")).toBeVisible();
  await expect(page.locator("#forecast-days tr")).toHaveCount(7);
  await expect(page.locator("#forecast-days th").first()).toHaveText("29 Dec");
  await expect(page.locator("#forecast-days th").last()).toHaveText("4 Jan");
  await expect(page.locator("#forecast-days tr").nth(1).locator("td").last()).toHaveText("—");
  await page.context().setOffline(true);
  await expect(page.locator("#forecast-status")).toContainText("Offline");
  await page.clock.fastForward(20 * 60000);
  await expect(page.locator("#forecast-result")).toBeHidden();
  await expect(page.locator("#forecast-status")).toContainText("expired");
});

test("A dry hour after a storm keeps depth, recent snow and future snow separate", async ({ page }) => {
  const data = sample();
  const h = data.hourly;
  h.snow_depth[cutoff + 1] = 1.2;
  h.snowfall[cutoff - 168] = 42; // Outside the seven-day window.
  h.snowfall[cutoff - 167] = 10;
  h.snowfall[cutoff - 24] = 2;
  h.snowfall[cutoff - 23] = 3;
  h.snowfall[cutoff] = 1;
  h.snowfall[cutoff + 24] = 5;
  h.snowfall[cutoff + 25] = 9;
  await page.route(api, (route) => route.fulfill({ json: data }));
  await page.goto("/conditions.html");
  await page.locator("#forecast-load").click();
  await expect(page.locator("#forecast-last")).toHaveText("29 Dec 21:00 – 29 Dec 22:00 IST · 1 cm · Model estimate");
  await expect(page.locator("#forecast-depth")).toHaveText("98 cm");
  await expect(page.locator("#forecast-depth-time")).toContainText("29 Dec 22:00 IST");
  await expect(page.locator("#forecast-past-day")).toHaveText("4 cm");
  await expect(page.locator("#forecast-past-week")).toHaveText("16 cm");
  await expect(page.locator("#forecast-next-day")).toHaveText("5 cm");
  await expect(page.locator("#forecast-snow")).toHaveText("0 cm");
  const more = page.locator("#forecast-more");
  await expect(more).toBeHidden();
  await page.getByRole("button", { name: "Show all 24 hours" }).press("Enter");
  await expect(more.locator("tr")).toHaveCount(18);
  await expect(more.locator("th").last()).toHaveText("30 Dec 22:00");
  await expect(more.locator("td").last()).toHaveText("5");
  await page.getByRole("button", { name: "Show six hours" }).click();
  await expect(more).toBeHidden();
});

test("Last snowfall combines consecutive hours across midnight and flags partial history", async ({ page }) => {
  const data = sample();
  const snow = data.hourly.snowfall;
  snow[cutoff - 30] = 7;
  snow[cutoff - 22] = 0.2;
  snow[cutoff - 21] = 1.1;
  snow[cutoff + 1] = 5;
  await page.route(api, (route) => route.fulfill({ json: data }));
  await page.goto("/conditions.html");
  await page.locator("#forecast-load").click();
  const latest = page.locator("#forecast-last");
  await expect(latest).toHaveText("28 Dec 23:00 – 29 Dec 01:00 IST · 1.3 cm · Model estimate");
  snow[cutoff - 23] = null;
  await page.locator("#forecast-load").click();
  await expect(latest).toContainText("1.3 cm (partial record)");
  snow[cutoff - 10] = null;
  await page.locator("#forecast-load").click();
  await expect(latest).toContainText("Unknown");
  await page.locator("#forecast-facilities").click();
  await expect(page.locator("#facilities-gulmarg")).toHaveJSProperty("open", true);
});

test("Missing depth and incomplete snowfall windows never become zero", async ({ page }) => {
  const data = sample();
  data.hourly.snow_depth[cutoff] = null;
  data.hourly.snowfall[cutoff - 25] = null;
  data.hourly.snowfall[cutoff] = 0.02;
  await page.route(api, (route) => route.fulfill({ json: data }));
  await page.goto("/conditions.html");
  await page.locator("#forecast-load").click();
  await expect(page.locator("#forecast-depth")).toHaveText("—");
  await expect(page.locator("#forecast-past-week")).toHaveText("—");
  await expect(page.locator("#forecast-past-day")).toHaveText("<0.1 cm");
  await expect(page.locator("#forecast-next-day")).toHaveText("0 cm");
  data.hourly.snow_depth[cutoff] = 0;
  data.hourly.snowfall[cutoff] = null;
  await page.locator("#forecast-load").click();
  await expect(page.locator("#forecast-last")).toContainText("Unknown");
  await expect(page.locator("#forecast-depth")).toHaveText("0 cm");
  await expect(page.locator("#forecast-past-day")).toHaveText("—");
});

test("Rejects stale, inconsistent, wrong-area and malformed data and recovers after a failure", async ({ page }) => {
  const changes = [
    (d) => { d.daily.time[0] = "2026-12-28"; },
    (d) => { d.hourly.time.pop(); },
    (d) => { d.utc_offset_seconds = 0; },
    (d) => { d.latitude = 30.54; },
    (d) => { d.hourly_units.snowfall = "inch"; },
    (d) => { d.hourly_units.snow_depth = "cm"; },
    (d) => { d.hourly.snow_depth[cutoff] = -1; },
    (d) => { d.daily.temperature_2m_min[1] = 14; },
    (d) => { d.hourly.temperature_2m.fill(null); },
    (d) => { d.daily.snowfall_sum[2] = -3; },
  ];
  let attempt = 0;
  await page.route(api, (route) => {
    const data = sample();
    const change = changes[attempt++];
    if (change) change(data);
    if (attempt === changes.length + 1) return route.fulfill({ status: 429 });
    return route.fulfill({ json: data });
  });
  await page.goto("/conditions.html");
  for (let i = 0; i <= changes.length; i++) {
    await page.locator("#forecast-load").click();
    await expect(page.locator("#forecast-status")).toContainText("unavailable");
    await expect(page.locator("#forecast-result")).toBeHidden();
    await expect(page.locator("#weather a").first()).toBeVisible();
  }
  await page.locator("#forecast-load").click();
  await expect(page.locator("#forecast-result")).toBeVisible();
  await page.route(api, (route) => route.abort());
  await page.locator("#forecast-load").click();
  await expect(page.locator("#forecast-status")).toContainText("unavailable");
  await expect(page.locator("#forecast-result")).toBeHidden();
});

test("Switching places cancels a slow request and a timeout leaves official reports available", async ({ page }) => {
  await page.route(api, () => {});
  await page.goto("/conditions.html");
  for (const point of ["gulmarg", "solang"]) {
    const started = page.waitForRequest(api);
    await page.locator("#forecast-load").click();
    await started;
    if (point === "gulmarg") await page.locator("#forecast-place").selectOption("solang");
  }
  await page.clock.fastForward(12500);
  await expect(page.locator("#forecast-status")).toContainText("unavailable for Solang Valley");
  await expect(page.locator("#forecast-load")).toBeEnabled();
  await expect(page.locator("#bulletins a").first()).toBeVisible();
});

test("Loaded results work on small screens, pass accessibility checks and stay out of print", async ({ page }) => {
  await page.route(api, (route) => route.fulfill({ json: sample() }));
  await page.goto("/conditions.html");
  await page.locator("#forecast-load").click();
  await expect(page.locator("#forecast-days")).toBeVisible();
  await page.locator("#forecast-expand").click();
  for (const width of [1280, 780, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.locator("html").evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.clock.resume();
  const scan = await new AxeBuilder({ page }).include("#forecast")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(scan.violations.map((issue) => issue.id)).toEqual([]);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#forecast")).toBeHidden();
  await expect(page.locator("#checklist")).toBeVisible();
});
