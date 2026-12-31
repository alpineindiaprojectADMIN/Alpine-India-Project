import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { fixture, origin } from "./fixtures/snowpack.mjs";
import { handle } from "../snowpack/worker.mjs";

const now = Date.parse("2026-12-31T10:10:00+05:30");
const tap = (p, name) => p.getByRole("button", { name, exact: true }).click();
test("Two separate browser accounts, mutual consent, wave, withdrawal and deletion", async ({
  browser,
}) => {
  const { env, sign, publicKey, db } = await fixture();
  async function rider(name, width) {
    const context = await browser.newContext({
      viewport: { width, height: 800 },
      reducedMotion: "reduce",
    });
    const p = await context.newPage();
    await p.clock.setFixedTime(now);
    let loads = 0;
    await p.route("**/*", async (route) => {
      const req = route.request();
      if (req.url() === "https://accounts.google.com/gsi/client") {
        loads++;
        const nonce = await p.locator("#google").getAttribute("data-nonce");
        const credential = await sign(nonce, name);
        return route.fulfill({
          contentType: "application/javascript",
          body: `
          window.google={accounts:{id:{initialize(o){this.callback=o.callback},
          renderButton(el){const btn=document.createElement("button");btn.textContent="Google test";
          btn.onclick=()=>this.callback({credential:${JSON.stringify(credential)}});el.append(btn)}}}};`,
        });
      }
      expect(new URL(req.url()).origin).toBe(origin);
      const headers = await req.allHeaders();
      const response = await handle(
        new Request(req.url(), {
          method: req.method(),
          headers,
          body: req.postData() ?? undefined,
        }),
        env,
        now,
        publicKey,
      );
      const out = Object.fromEntries(response.headers);
      const cookie = response.headers.getSetCookie()[0];
      if (cookie) out["set-cookie"] = cookie;
      // Chromium follows HTTP redirects outside Playwright's route handler.
      // Keep the next navigation on the mock origin, including Set-Cookie.
      if (response.status === 303) {
        expect(out.location).toBe("/");
        delete out.location;
        return route.fulfill({
          status: 200,
          headers: out,
          body: '<meta http-equiv="refresh" content="0;url=/">',
        });
      }
      await route.fulfill({
        status: response.status,
        headers: out,
        body: await response.text(),
      });
    });
    await p.goto(origin);
    expect(loads).toBe(0);
    await p.getByLabel("Private test code").fill("example");
    await p.getByRole("checkbox").check();
    await tap(p, "Continue to Google sign-in");
    await tap(p, "Google test");
    await p.getByLabel("Riding nickname").fill(name);
    await tap(p, "Save account profile");
    await expect(p.getByRole("heading", { name })).toBeVisible();
    await p.getByText("Add a friend").click();
    return p;
  }
  const a = await rider("Ridge", 320),
    b = await rider("Pine", 390);
  await tap(a, "Create invite code");
  await b.getByLabel("Friend’s code").fill(await a.locator("code").innerText());
  await tap(b, "Request to join");
  await expect(b.getByText("Waiting for approval")).toBeVisible();
  await a.getByText("Done").click();
  await tap(a, "Accept");
  await a.getByText("Share a resort").click();
  await a.getByLabel("Today’s resort").selectOption("auli");
  await a.getByLabel(/Share only with Pine/).check();
  await tap(a, "Confirm check-in");
  await expect(a.getByText(/You shared Auli/)).toBeVisible();
  await b.reload();
  await expect(b.getByText("Checked in · Auli")).toBeVisible();
  await tap(b, "👋 Wave");
  await expect(b.getByText("Wave sent")).toBeVisible();
  await a.reload();
  await expect(a.getByText("👋 Waved to you")).toBeVisible();
  const checks = await new AxeBuilder({ page: a })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(checks.violations.map((v) => v.id)).toEqual([]);
  expect(await a.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await a.getByText("Start a pack").click();
  await a.getByLabel("Pack name").fill("Glacier group");
  await a.getByLabel(/Public in the pilot/).check();
  await tap(a, "Create pack");
  await b.reload();
  await b.getByText("Find or join a pack").click();
  await tap(b, "Request membership");
  await a.reload();
  await a.getByText(/Glacier group · Public/).click();
  await a.getByText("Members and requests").click();
  await tap(a, "Approve");
  await b.reload();
  await b.getByText(/Glacier group · Public/).click();
  await b.getByText("Plan a trip").click();
  await b.getByLabel(/Meet in the next/).fill("2027-01-01T09:15");
  await b.getByLabel("Public meeting point").fill("Ticket desk");
  await tap(b, "Create trip");
  await a.reload();
  await a.getByText(/Glacier group · Public/).click();
  await expect(a.getByText(/Ticket desk/)).toBeVisible();
  await tap(a, "Join trip");
  await a.getByText(/Glacier group · Public/).click();
  await expect(a.getByText(/2 spaces left/)).toBeVisible();
  await tap(a, "Leave trip");
  await tap(a, "Stop all sharing");
  await expect(a.getByText("Share a resort")).toBeVisible();
  await b.reload();
  await expect(b.getByText("No shared check-in")).toBeVisible();
  await b.getByText("Manage connection").click();
  await tap(b, "Block");
  await expect(b.getByText("Blocked")).toBeVisible();
  await a.reload();
  await expect(
    a.getByRole("heading", { name: "Pine", exact: true }),
  ).toHaveCount(0);
  await a.getByText("Privacy & account").click();
  await a.getByLabel(/Permanently remove/).check();
  await tap(a, "Delete account");
  await expect(a.getByText("Your riding circle")).toBeVisible();
  expect(db.prepare("SELECT COUNT(*) n FROM riders").get().n).toBe(1);
  await a.context().close();
  await b.context().close();
});
