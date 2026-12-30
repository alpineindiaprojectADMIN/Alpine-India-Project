import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const origin = "https://alpineindiaproject.com";
const endpoint = "https://aip-mobile-metrics.alpine-india-project.workers.dev/event";
test.use({ serviceWorkers: "block", reducedMotion: "reduce" });

async function beta(page) {
  const events = [];
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin && url.pathname.startsWith("/app/")) {
      return route.fulfill({ path: "." + url.pathname + (url.pathname === "/app/" ? "index.html" : "") });
    }
    if (request.url() !== endpoint) throw Error("Unexpected connection to " + url.hostname);
    expect(request.method()).toBe("POST");
    expect(request.headers().referer).toBeUndefined();
    expect(request.headers().cookie).toBeUndefined();
    events.push(request.postData());
    return route.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": origin } });
  });
  await page.goto(origin + "/app/?private=test#fragment");
  await expect(page.getByRole("button", { name: "Load Gulmarg forecast" })).toBeVisible();
  return events;
}

test("only opted-in visits send fixed counts and withdrawal stops them", async ({ page }) => {
  await page.setViewportSize({width: 320, height: 760});
  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  const events = await beta(page);
  const button = name => page.getByRole("button", { name, exact: true });
  const resorts = () => page.getByRole("tab", { name: "Resorts" }).click();
  await page.evaluate(() => globalThis.dispatchEvent(new Event("appinstalled")));
  await button("No thanks").click();
  await page.reload();
  await expect(button("Ride together")).toBeVisible();
  await expect(button("Allow counts")).toHaveCount(0);
  await resorts();
  expect(events).toEqual([]);
  await button("Allow counts").focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => events.length).toBe(1);
  const version = JSON.parse(readFileSync("mobile/app.json")).expo.version;
  expect(events[0]).toBe("open,other,v" + version + ",daily,monthly,standalone,first");
  await button("Useful").click();
  await expect(page.getByText("Thanks for testing AIP.")).toBeVisible();
  await page.evaluate(() => globalThis.dispatchEvent(new Event("appinstalled")));
  await expect.poll(() => events.length).toBe(3);
  await page.reload();
  await expect(button("Pistes and lifts")).toBeVisible();
  await button("Pistes and lifts").click();
  await expect.poll(() => events.slice(1)).toEqual(["useful","installed","open,other,v" + version + ",standalone","map"]);
  await resorts();
  await button("Turn off counts").click();
  await page.reload();
  await button("Ride together").click();
  await button("Help").click();
  await expect(page.getByText("Simulation only")).toBeVisible();
  expect(events.length).toBe(5);
});

test("privacy signals override a saved choice", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("aip.beta.counts.v1", JSON.stringify({ choice: "on" }));
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
  });
  const events = await beta(page);
  await page.getByRole("button", {name:"Pistes and lifts"}).click();
  await page.getByRole("tab", {name:"Resorts"}).click();
  await expect(page.getByText("Add AIP to your home screen")).toBeVisible();
  await expect(page.getByText("Beta counts are on")).toHaveCount(0);
  expect(events).toEqual([]);
});

test("returning estimates roll over at midnight in India and blocked writes stop counting", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-31T18:29:00Z"));
  const events = await beta(page);
  await page.getByRole("button", { name: "Allow counts" }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("aip.beta.counts.v1"))?.day)).toBe("2026-12-31");
  await page.clock.setFixedTime(new Date("2026-12-31T18:31:00Z"));
  await page.reload();
  await expect.poll(() => events[1]).toMatch(/,daily,returning,monthly$/);
  await page.getByRole("tab", { name: "Resorts" }).click();
  await page.evaluate(() => {
    Storage.prototype.setItem = Storage.prototype.removeItem = () => { throw Error("Storage denied"); };
  });
  await page.getByRole("button", { name: "Turn off counts" }).click();
  await page.getByRole("tab", { name: "Map", exact: true }).click();
  await expect(page.getByText(/Partial coverage/)).toBeVisible();
  expect(events.length).toBe(2);
});
