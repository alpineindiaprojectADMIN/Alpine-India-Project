import { test, expect } from "@playwright/test";
import data from "../content/public-roadmap.json" with { type: "json" };
import { published, repository, sync } from "../tools/public.mjs";

test("Only explicitly linked summaries offer an issue link on the roadmap", async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
  await page.goto("/roadmap.html");
  const base = "https://github.com/" + repository + "/issues/";
  const linked = published(data).filter((item) => item.issue);
  expect(linked.length).toBeGreaterThan(0);
  await expect(page.locator('main a[href^="' + base + '"]')).toHaveCount(linked.length);
  for (const { id, issue } of linked) {
    const link = page.locator("#" + id).getByRole("link", { name: "GitHub issue #" + issue, exact: true });
    await expect(link).toHaveAttribute("href", base + issue);
  }
});

test("Status imports require a publication label and exactly one status", () => {
  const record = data.find((entry) => entry.approved && entry.issue);
  for (const labels of [["roadmap:Delivered"], ["publishable"], ["publishable", "roadmap:Delivered", "roadmap:Exploring"]]) {
    expect(() => sync([record], new Map([[record.issue, labels]]))).toThrow();
  }
});
