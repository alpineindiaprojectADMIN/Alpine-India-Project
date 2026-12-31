import { test, expect } from "@playwright/test";
test.use({ serviceWorkers: "block" });
test("District advisories are opt-in, stale warnings disappear and other districts stay separate", async ({
  page,
}) => {
  let loads = 0;
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (
      url.origin === "https://alpineindiaproject.com" &&
      url.pathname.startsWith("/app/")
    ) {
      return route.fulfill({
        path:
          ".." + url.pathname + (url.pathname === "/app/" ? "index.html" : ""),
      });
    }
    expect(new URL(route.request().url()).pathname).toBe("/advisories");
    loads++;
    return route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      json: {
        checked: now - 5000,
        partial: false,
        notices: [
          {
            id: "1000000000000001",
            event: "Avalanche",
            headline: "Sample district advisory",
            sender: "Test source",
            sent: now - 6000,
            from: now - 5000,
            expires: now + 60000,
            resorts: ["gulmarg"],
          },
          {
            id: "1000000000000002",
            event: "Wind",
            headline: "Other region",
            sender: "Test source",
            sent: now - 6000,
            from: now - 5000,
            expires: now + 60000,
            resorts: ["auli"],
          },
        ],
      },
    });
  });
  await page.goto("https://alpineindiaproject.com/app/");
  const launch = page.getByRole("button", {
    name: "Avalanche & area advisories",
  });
  await expect(launch).toBeVisible();
  expect(loads).toBe(0);
  await launch.click();
  await expect.poll(() => loads).toBe(1);
  await expect(page.getByText("Sample district advisory")).toBeVisible();
  await expect(page.getByText("Other region")).toHaveCount(0);
  await page.clock.fastForward(65000);
  await expect(page.getByText(/No verified current avalanche/)).toBeVisible();
  await expect(page.getByText("Sample district advisory")).toHaveCount(0);
});
