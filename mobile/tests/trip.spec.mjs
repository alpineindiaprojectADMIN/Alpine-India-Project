import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
  await page.goto("/");
  await expect(page.getByText("Example Ridge", { exact: true })).toBeVisible();
});

test("A saved trip survives an offline restart, expires and can be deleted", async ({ page, context }) => {
  const press = async (label) => page.getByRole("button", { name: label, exact: true }).click();
  await expect(page.getByText("82 cm")).toBeVisible();
  await expect(page.getByText("0 cm", { exact: true })).toBeVisible();
  await press("See 48 h and 72 h snowfall");
  await expect(page.getByText("Unknown", { exact: true })).toHaveCount(3);
  await press("Prepare offline trip");
  await expect(page.getByText("Preview ready offline")).toBeVisible();
  await page.getByLabel("Meeting point").fill("Practice gate");
  await page.getByLabel("Lesson note").fill("Demo at ten");
  await page.getByRole("checkbox").first().click();
  await press("Save on this device");
  await expect(page.getByText("Trip saved on this device.")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto("/");
  await expect(reopened.getByText(/Offline · Fictional demo/)).toBeVisible();
  await reopened.getByText("Test expiry at 09:05").click();
  await expect(reopened.getByText("Unconfirmed", { exact: true })).toBeVisible();
  await expect(reopened.getByText("Forecast expired")).toBeVisible();
  await expect(reopened.getByText("82 cm")).toHaveCount(0);
  await reopened.getByText("Help", { exact: true }).click();
  await expect(reopened.getByText(/Practice gate/)).toBeVisible();
  await reopened.getByText("Simulate dialler").click();
  await expect(reopened.getByText(/No call placed/)).toBeVisible();
  await reopened.getByText("Return to trip").click();
  await reopened.getByRole("tab", { name: "Saved" }).click();
  await expect(reopened.getByRole("checkbox").first()).toBeChecked();
  await expect(reopened.getByText(/Demo at ten/)).toBeVisible();
  await reopened.getByText("Delete trip").click();
  await reopened.getByText("Confirm deletion").click();
  await reopened.reload();
  await reopened.getByRole("tab", { name: "Saved" }).click();
  await expect(reopened.getByLabel("Meeting point")).toHaveValue("Blue Sign");
  await expect(reopened.getByLabel("Lesson note")).toHaveValue("");
  await expect(reopened.getByRole("checkbox").first()).not.toBeChecked();
  expect(await reopened.evaluate(() => localStorage.getItem("aip.demo.trip.v1"))).toBeNull();
});

test("Map, list and practice area switch work on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 660 });
  for (const name of ["Today", "Saved", "Map", "Explore"]) {
    await page.getByRole("tab", { name }).click();
    await expect(page.getByRole("button", { name: "Help" })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    if (name === "Map") {
      await page.getByRole("button", { name: "Intermediate" }).click();
      await expect(page.getByText("East Turn")).toBeVisible();
      await expect(page.getByText("Birch Lane")).toHaveCount(0);
      await page.getByText("List only").click();
      await expect(page.getByText("East Turn")).toBeVisible();
    }
  }
  await page.getByText("Older snow remains", { exact: true }).click();
  await expect(page.getByText(/Correct\./)).toBeVisible();
  await page.getByText("Switch to Cedar Bowl").click();
  await expect(page.getByText("54 cm")).toBeVisible();
});

test("Blocked storage leaves the demo usable and gives no false confirmation", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("disabled");
      },
    });
  });
  await page.reload();
  await expect(page.getByText(/Device storage unavailable/)).toBeVisible();
  await page.getByRole("tab", { name: "Saved" }).click();
  await page.getByText("Save on this device").click();
  await expect(page.getByText(/Could not change device storage/)).toBeVisible();
  await expect(page.getByText("Trip saved on this device.")).toHaveCount(0);
  await page.getByRole("button", { name: "Help" }).click();
  await expect(page.getByText("No trip saved yet.")).toBeVisible();
});

test("The five screens expose controls to assistive technology", async ({ page }) => {
  for (const name of ["Today", "Map", "Explore", "Saved", "Help"]) {
    await page.getByRole(name === "Help" ? "button" : "tab", { name }).click();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => [name, v.id, v.nodes[0].target])).toEqual([]);
  }
});

test("Replacing a trip requires confirmation and changes the offline area", async ({ page }) => {
  const saved = () => page.getByRole("tab", { name: "Saved" }).click();
  await saved();
  await page.getByText("Save on this device").click();
  await page.getByRole("tab", { name: "Explore" }).click();
  await page.getByText("Switch to Cedar Bowl").click();
  await saved();
  await page.getByText("Prepare Cedar Bowl").click();
  await page.getByText("Cancel", { exact: true }).click();
  await expect(page.getByText(/Blue Sign/)).toBeVisible();
  await page.getByText("Prepare Cedar Bowl").click();
  await page.getByText("Replace saved trip").click();
  await page.reload();
  await expect(page.getByText("Cedar Bowl", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Help" }).click();
  await expect(page.getByText(/Cedar gate/)).toBeVisible();
});
