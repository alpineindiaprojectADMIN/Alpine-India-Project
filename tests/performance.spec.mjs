import { test, expect, chromium } from "@playwright/test";
import lighthouse from "lighthouse";

test("Lighthouse mobile performance", async ({ baseURL }) => {
  test.setTimeout(90000);
  const port = 9417;
  const browser = await chromium.launch({ args: ["--remote-debugging-port=" + port] });
  try {
    const { lhr } = await lighthouse(baseURL, {
      port,
      onlyCategories: ["performance"],
      // Keep synthetic visits out of the production analytics dashboard.
      blockedUrlPatterns: [
        "https://fonts.googleapis.com/*", "https://fonts.gstatic.com/*",
        "https://static.cloudflareinsights.com/*", "https://cloudflareinsights.com/*",
      ],
    });
    expect(lhr.runtimeError).toBeUndefined();
    const score = Math.round(lhr.categories.performance.score * 100);
    console.log("Lighthouse mobile performance:", score);
    expect(score).toBeGreaterThanOrEqual(70);
  } finally {
    await browser.close();
  }
});
