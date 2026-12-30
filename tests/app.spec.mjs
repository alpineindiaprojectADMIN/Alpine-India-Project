import { expect, test } from "@playwright/test";

test("The installable beta works offline and leaves the website alone", async ({ context, page, baseURL }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text().slice(0, 140));
  });
  const external = [];
  await context.route("https://**", route => {
    external.push(new URL(route.request().url()).hostname);
    return route.abort();
  });
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/app/");
  await expect(page.getByRole("button", { name: "Load Gulmarg forecast" })).toBeVisible();
  await page.getByRole("tab", { name: "Resorts" }).click();
  await expect(page.getByText("Preview ready offline")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Add AIP to your home screen")).toBeVisible();
  await page.getByRole("button", { name: "Favourite Auli" }).click();
  const status = await page.evaluate(async () => {
    const worker = await navigator.serviceWorker.ready;
    const keys = await globalThis.caches.keys();
    const cache = await globalThis.caches.open(keys.find(key => key.startsWith("aip-resort-beta-")));
    return {
      scope: worker.scope,
      root: Boolean(await navigator.serviceWorker.getRegistration("/")),
      urls: (await cache.keys()).map(item => item.url),
    };
  });
  expect(status.scope).toBe(baseURL + "/app/");
  expect(status.root).toBe(false);
  expect(status.urls.length).toBeGreaterThan(8);
  expect(status.urls.every(url => url.startsWith(status.scope))).toBe(true);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
  await context.setOffline(true);
  const cold = await context.newPage();
  await cold.goto("/app/?launch=test");
  await expect(cold.getByRole("button", { name: "Load Gulmarg forecast" })).toBeDisabled();
  await cold.getByRole("tab", { name: "Resorts" }).click();
  await expect(cold.getByRole("button", { name: "Remove Auli" })).toBeVisible();
  await cold.getByRole("tab", { name: "Map", exact: true }).click();
  await expect(cold.getByText(/Partial coverage/)).toBeVisible();
  await cold.getByRole("button", { name: "Help" }).click();
  await expect(cold.getByText("Simulation only")).toBeVisible();
  await context.setOffline(false);
  await page.goto("/");
  expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
});
