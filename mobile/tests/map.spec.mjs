import { test, expect } from "@playwright/test";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const tap = (page, name) => button(page, name).click();
const tab = (page, name) => page.getByRole("tab", { name, exact: true }).click();
test("both cartographic layers are offline and the same overlays remain on top", async ({
  page,
  context,
}) => {
  const outside = [];
  await context.route("https://**", (route) => {
    outside.push(route.request().url());
    return route.abort();
  });
  await page.goto("/");
  await tab(page, "Resorts");
  await expect(page.getByText("Preview ready offline")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  for (const [id, name] of [
    ["gulmarg", null],
    ["auli", /Auli Uttarakhand/],
    ["solang", /Solang Valley Himachal/],
  ]) {
    if (name) {
      await tab(page, "Resorts");
      await page.getByRole("button", { name }).click();
    }
    await tab(page, "Map");
    const map = page.locator("#mountain-map");
    await expect(map.locator("svg")).toBeVisible();
    for (const layer of ["terrain", "satellite"]) {
      if (layer === "satellite") await tap(page, "Satellite");
      await expect
        .poll(() =>
          map
            .locator("img")
            .evaluateAll(
              (images, needle) => images.some((i) => i.src.includes(needle) && i.naturalWidth > 300),
              id + "-" + layer,
            ),
        )
        .toBe(true);
      await expect(map.locator("svg path").first()).toBeAttached();
    }
    await expect(page.getByText(/Historical imagery/)).toBeVisible();
  }
  expect(outside).toEqual([]);
});

test("zoom, drag, keyboard, feature focus, elevation and wide mode", async ({ page }) => {
  await page.goto("/");
  await tab(page, "Map");
  const map = page.locator("#mountain-map");
  await tap(page, "Hide labels");
  await expect(map.getByText("Apharwat")).toHaveCount(0);
  await tap(page, "Show labels");
  await expect(map.getByText("Apharwat")).toBeVisible();
  await map.click({ position: { x: 64, y: 106 } });
  await expect(page.getByText(/Pin · ≈/)).toBeVisible();
  await tap(page, "Zoom in");
  await expect(page.getByText(/1\.5×/)).toBeVisible();
  const path = map.locator("svg path").first();
  const d = await path.getAttribute("d");
  const box = await map.boundingBox();
  await page.mouse.move(box.x + 170, box.y + 160);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 160, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => path.getAttribute("d")).not.toBe(d);
  await map.focus();
  await page.keyboard.press("+");
  await expect(page.getByText(/2\.3×/)).toBeVisible();
  await tap(page, "Reset map");
  await page.getByRole("button", { name: /Groomer Run/ }).click();
  await expect(button(page, "Show all")).toBeVisible();
  await tap(page, "Expand");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("#mountain-expanded")).toBeVisible();
  await expect(button(page, "Exit map")).toBeInViewport();
  await tap(page, "Exit map");
  await expect(map).toBeVisible();
});

test("location needs a tap, stays local, expires and handles off-map or denied fixes", async ({ page }) => {
  const outside = [];
  await page.route("https://**", (route) => {
    outside.push(route.request().url());
    return route.abort();
  });
  await page.clock.install();
  await page.addInitScript(() => {
    window.fixes = 0;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition(ok, deny) {
          window.fixes++;
          if (window.fixes === 3) return deny({ code: 1 });
          ok({ coords: { longitude: window.fixes === 1 ? 74.3651 : 0, latitude: 34.0328, accuracy: 12 } });
        },
      },
    });
  });
  await page.goto("/");
  await tab(page, "Map");
  expect(await page.evaluate(() => window.fixes)).toBe(0);
  const storage = await page.evaluate(() => JSON.stringify(localStorage));
  await tap(page, "My location");
  await expect(page.getByText(/One-time fix/)).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(storage);
  await page.clock.fastForward(61000);
  await expect(button(page, "My location")).toBeVisible();
  await tap(page, "My location");
  await expect(page.getByText(/Outside this resort/)).toBeVisible();
  await tap(page, "My location");
  await expect(page.getByText(/Location unavailable/)).toBeVisible();
  expect(outside).toEqual([]);
});
