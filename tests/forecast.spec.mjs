import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const api = "https://api.open-meteo.com/v1/forecast?*";
const hour = 3600000;
const day = Date.UTC(2026, 11, 29);
const range = (count, fn) => Array.from({ length: count }, (_, i) => fn(i));
const repeat = (count, n) => Array(count).fill(n);

// Synthetic India-local series. The test clock starts at 22:40 IST.
function sample() {
  return {
    latitude: 34.06, longitude: 74.36, elevation: 2672, utc_offset_seconds: 19800,
    hourly_units: {
      time: "iso8601", temperature_2m: "°C", apparent_temperature: "°C", wind_speed_10m: "km/h",
      wind_gusts_10m: "km/h", snowfall: "cm", visibility: "m",
    },
    daily_units: {
      time: "iso8601", temperature_2m_min: "°C", temperature_2m_max: "°C",
      snowfall_sum: "cm", wind_gusts_10m_max: "km/h",
    },
    hourly: {
      time: range(168, (i) => new Date(day + i * hour).toISOString().slice(0, 16)),
      temperature_2m: repeat(168, -5), apparent_temperature: repeat(168, -10),
      wind_speed_10m: repeat(168, 12), wind_gusts_10m: repeat(168, 21),
      snowfall: repeat(168, 0), visibility: repeat(168, 2500),
    },
    daily: {
      time: range(7, (i) => new Date(day + i * 24 * hour).toISOString().slice(0, 10)),
      temperature_2m_min: repeat(7, -8), temperature_2m_max: repeat(7, 1),
      snowfall_sum: repeat(7, 3), wind_gusts_10m_max: repeat(7, 38),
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
  expect(calls).toHaveLength(1);
  const request = calls[0];
  const params = new URL(request.url()).searchParams;
  expect([params.get("latitude"), params.get("longitude")]).toEqual(["30.536", "79.572"]);
  expect(params.get("timezone")).toBe("Asia/Kolkata");
  expect(params.get("forecast_days")).toBe("7");
  expect(request.headers().referer).toBeUndefined();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  await page.locator("#forecast-place").selectOption("solang");
  await expect(page.locator("#forecast-result")).toBeHidden();
  expect(calls).toHaveLength(1);
});

test("Shows IST across midnight, distinguishes unknown, trace and zero, and expires on the hour", async ({ page }) => {
  const data = sample();
  data.hourly.snowfall[23] = null;
  data.hourly.snowfall[25] = 0.02;
  data.daily.snowfall_sum[1] = null;
  await page.route(api, (route) => route.fulfill({ json: data }));
  await page.goto("/conditions.html?place=unknown#forecast");
  await page.locator("#forecast-load").click();
  await expect(page.locator("#forecast-hour")).toContainText("29 Dec 23:00 IST");
  await expect(page.locator("#forecast-stamp")).toContainText("29 Dec 22:40 IST");
  await expect(page.locator("#forecast-visibility")).toHaveText("2.5 km");
  await expect(page.locator("#forecast-snow")).toHaveText("—");
  const rows = page.locator("#forecast-hours tr");
  await expect(rows).toHaveCount(6);
  await expect(rows.nth(1).locator("th")).toHaveText("30 Dec 00:00");
  await expect(rows.nth(1).locator("td").last()).toHaveText("0");
  await expect(rows.nth(2).locator("td").last()).toHaveText("<0.1");
  await page.getByText("Seven-day forecast", { exact: true }).click();
  await expect(page.locator("#forecast-days tr")).toHaveCount(7);
  await expect(page.locator("#forecast-days tr").nth(1).locator("td").last()).toHaveText("—");
  await page.context().setOffline(true);
  await expect(page.locator("#forecast-status")).toContainText("Offline");
  await page.clock.fastForward(20 * 60000);
  await expect(page.locator("#forecast-result")).toBeHidden();
  await expect(page.locator("#forecast-status")).toContainText("expired");
});

test("Rejects stale, inconsistent, wrong-area and malformed data and recovers after a failure", async ({ page }) => {
  const changes = [
    (d) => { d.daily.time[0] = "2026-12-28"; },
    (d) => { d.hourly.time.pop(); },
    (d) => { d.utc_offset_seconds = 0; },
    (d) => { d.latitude = 30.54; },
    (d) => { d.hourly_units.snowfall = "inch"; },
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
  await page.locator("#forecast-result summary").click();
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
