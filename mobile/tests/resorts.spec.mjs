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
  const dates = page.locator('[aria-expanded][aria-describedby^="weather-"]');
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
  await page.locator('[aria-expanded][aria-describedby^="weather-"]').first().click();
  await expect(page.getByText(/Sunshine 6h 00m · Daylight 10h/)).toBeVisible();
  await expect(page.locator('[aria-expanded][aria-describedby^="weather-"]').first()).toHaveAccessibleDescription(
    /Partly cloudy.*Sunshine 6h 00m/,
  );
  await button(page, /Upper lift/).click();
  await expect(page.getByText("3,953 m · IST")).toBeVisible();
  await expect(page.getByText(/Sunshine 0m · Daylight 10h/)).toBeVisible();
  await expect(page.getByText("150 cm", { exact: true })).toBeVisible();
  await expect(page.getByText(/29 Dec · Snow/)).toBeVisible();
  await button(page, "Later days").click();
  await expect(page.locator('[aria-expanded][aria-describedby^="weather-"]').last()).toBeInViewport();
  await button(page, "Earlier days").click();
  await expect(page.locator('[aria-expanded][aria-describedby^="weather-"]').first()).toBeInViewport();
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

test("Local rider profile, home resort, offline guide and independent removal", async ({ page, context }) => {
  await button(page, "Favourite Gulmarg").click();
  await tab(page, "Resorts");
  await expect(page.getByText("Preview ready offline")).toBeVisible();
  await tab(page, "Profile");
  await button(page, "Create profile").click();
  await expect(button(page, "Save profile")).toBeDisabled();
  await page.getByRole("textbox", { name: "Nickname" }).fill("Glacier");
  await button(page, "Snowboard").click();
  await button(page, "Auli").click();
  await axe(page);
  await button(page, "Save profile").click();
  await context.setOffline(true);
  await page.reload();
  await tab(page, "Profile");
  await expect(page.getByText("Glacier", { exact: true })).toBeVisible();
  await expect(page.getByText("Snowboard", { exact: true })).toBeVisible();
  await button(page, "How to read the app").focus();
  await page.keyboard.press("Enter");
  await button(page, "Snow on the ground").click();
  await expect(page.getByText(/82 cm on the ground and 0 cm/)).toBeVisible();
  await axe(page);
  await button(page, "Home · Auli forecast").click();
  await expect(button(page, "Load Auli forecast")).toBeDisabled();
  await tab(page, "Profile");
  await button(page, "Edit profile").click();
  await page.getByRole("textbox").fill("Creek");
  await button(page, "Cancel").click();
  await expect(page.getByText("Glacier", { exact: true })).toBeVisible();
  await button(page, "Edit profile").click();
  await button(page, "Remove profile").click();
  await button(page, "Confirm removal").click();
  await page.reload();
  await tab(page, "Profile");
  await expect(button(page, "Create profile")).toBeVisible();
  await tab(page, "Resorts");
  await expect(button(page, "Remove Gulmarg")).toBeVisible();
});

test("Snowpack shares only the preview when requested, without GPS or profile data", async ({ page }) => {
  await page.evaluate(() => {
    window.calls = [];
    Object.defineProperty(navigator, "share", { value: async data => window.calls.push(data) });
    Object.defineProperty(navigator, "geolocation", { get() { window.calls.push("GPS"); } });
  });
  await tab(page, "Profile");
  await button(page, "Create profile").click();
  await page.getByRole("textbox").fill("Glacier");
  await button(page, "Save profile").click();
  await button(page, "Wave").click();
  await expect(page.getByText(/Anyone riding at Gulmarg/)).toBeVisible();
  await button(page, "Solang Valley").click();
  await expect(button(page, "Share wave")).toHaveCount(0);
  await button(page, "Wave").click();
  const wave = await page.getByText(/Anyone riding at Solang Valley today/).innerText();
  expect(await page.evaluate(() => window.calls)).toEqual([]);
  await button(page, "Share wave").click();
  await button(page, "Close wave").click();
  await button(page, "Ride together").click();
  const invitation = await page.getByText(/Ride together at Solang Valley on/).innerText();
  await button(page, "Share invitation").click();
  const calls = await page.evaluate(() => window.calls);
  expect(calls).toEqual([{ text: wave }, { text: invitation }]);
  expect(JSON.stringify(calls)).not.toContain("Glacier");
  await tab(page, "Resorts");
  await button(page, "Clear local data").click();
  await button(page, "Confirm clear").click();
  await tab(page, "Profile");
  await expect(button(page, "Create profile")).toBeVisible();
});

test("Profile and resort guides fit narrow screens and open only chosen links", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    window.links = [];
    window.open = url => window.links.push(url);
  });
  await tab(page, "Profile");
  await expect(button(page, "AIP Academy")).toBeVisible();
  expect(await page.evaluate(() => window.links)).toEqual([]);
  await button(page, "AIP Academy").click();
  for (const width of [320, 360, 390, 430, 540, 768, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    await tab(page, "Profile");
    await button(page, "How to read the app").click();
    await button(page, "Updates, gaps").click();
    const fits = () => page.evaluate(() => [...document.querySelectorAll('div')].every(
      el => el.scrollWidth <= el.clientWidth + 1 || el.clientWidth === 0));
    expect(await fits()).toBe(true);
    await tab(page, "Resorts");
    for (const name of ["Gulmarg", "Auli", "Solang Valley"]) {
      await button(page, "Resort info & tickets · " + name).click();
    }
    expect(await fits()).toBe(true);
    await expect(page.getByText(/Ski pass price and opening status unconfirmed/)).toHaveCount(3);
    await expect(page.getByText(/2026 archive lists return travel/)).toBeVisible();
  }
  await axe(page);
  for (const link of await button(page, "Google Maps").all()) await link.click();
  const [academy, ...maps] = await page.evaluate(() => window.links);
  expect(academy).toBe("https://alpineindiaproject.com/academy.html");
  expect(maps.map(url => new URL(url).searchParams.get("query"))).toEqual([
    "Gulmarg, Jammu and Kashmir, India", "Auli, Uttarakhand, India", "Solang Valley, Himachal Pradesh, India",
  ]);
});

test("Account entry is isolated from guest data and back links restore Profile", async ({ page }) => {
  await page.goto("/#profile");
  await expect(page.getByRole("tab", { name: "Profile" })).toHaveAttribute("aria-selected", "true");
  await page.evaluate(() => { window.open = url => window.destination = url; });
  await button(page, "Sign in or create account").click();
  expect(await page.evaluate(() => window.destination)).toBe("https://aip-snowpack.alpine-india-project.workers.dev/");
  await tab(page, "Forecast");
  await expect(button(page, "Load Gulmarg forecast")).toBeVisible();
});
