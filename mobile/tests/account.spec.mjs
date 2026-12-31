import { test, expect } from "@playwright/test";
import { fixture } from "./fixtures/snowpack.mjs";
import { handle } from "../snowpack/worker.mjs";
import { appOrigin, accountOrigin } from "../snowpack/device.mjs";
import { digest, day, random } from "../snowpack/data.mjs";

test.use({ serviceWorkers: "block", reducedMotion: "reduce" });
test("One device login restores Profile, favourites and Snowpack without exposing guest preferences", async ({
  page,
  context,
  browserName,
}) => {
  const { env, db } = await fixture();
  const secret = random();
  db.prepare("INSERT INTO riders(subject) VALUES('first')").run();
  db.prepare("INSERT INTO sessions(digest,rider,expires) VALUES(?,1,?)").run(
    await digest(secret),
    Date.now() + day,
  );
  await context.addCookies([
    {
      url: accountOrigin,
      name: "__Host-aip",
      value: secret,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    },
  ]);
  const received = [];
  await page.route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === appOrigin && url.pathname.startsWith("/app/")) {
      return route.fulfill({
        path:
          ".." + url.pathname + (url.pathname === "/app/" ? "index.html" : ""),
      });
    }
    expect(url.origin).toBe(accountOrigin);
    const headers = await req.allHeaders();
    // WebKit omits Cookie in intercepted request headers. Forward its
    // actual cookie jar only on the mock account page's own navigations.
    if (
      browserName === "webkit" &&
      !headers.cookie &&
      url.pathname === "/" &&
      req.isNavigationRequest()
    ) {
      headers.cookie = (await context.cookies(req.url()))
        .map(({ name, value }) => name + "=" + value)
        .join("; ");
    }
    if (url.pathname === "/device") expect(headers.cookie).toBeUndefined();
    const response = await handle(
      new Request(req.url(), {
        method: req.method(),
        headers,
        body: req.postData() ?? undefined,
      }),
      env,
    );
    received.push([url.pathname, response.status]);
    const out = Object.fromEntries(response.headers);
    const cookies = response.headers.getSetCookie();
    // A route handler only intercepts the first HTTP hop. Simulate the
    // follow-up GET inside the browser so requests never leave this fixture.
    if (cookies.length) out["set-cookie"] = cookies.join("\n");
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
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto(appOrigin + "/app/#profile");
  await button("Create profile").click();
  await page.getByLabel("Nickname").fill("Glacier");
  await button("Save profile").click();
  await page.getByRole("tab", { name: "Resorts" }).click();
  await button("Favourite Auli").click();
  await page.getByRole("tab", { name: "Profile" }).click();
  expect(received).toEqual([]);
  await button("Sign in or create account").click();
  await button("Continue in AIP").click();
  await expect(button("Open Snowpack")).toBeVisible();
  expect(db.prepare("SELECT nickname FROM riders").get().nickname).toBeNull();
  expect(db.prepare("SELECT * FROM favourites").all()).toHaveLength(0);
  await button("Review guest profile to import").click();
  await expect(page.getByLabel("Nickname")).toHaveValue("Glacier");
  await button("Save profile").click();
  await button("Add guest favourites (1)").click();
  await expect(button("Add guest favourites (1)")).toHaveCount(0);
  await page.reload();
  await page.getByRole("tab", { name: "Profile" }).click();
  await expect(page.getByText("AIP ACCOUNT", { exact: true })).toBeVisible();
  await expect(page.getByText("Glacier", { exact: true })).toBeVisible();
  expect(db.prepare("SELECT area FROM favourites").get().area).toBe("auli");
  await context.clearCookies();
  // Simulate the outer document scrolling during a standalone browser
  // handoff. Only the inner Profile scroll view should move.
  const menu = page.getByRole("tablist", { name: "Main navigation" });
  const bottomGap = () =>
    menu.evaluate((el) =>
      Math.round(window.innerHeight - el.getBoundingClientRect().bottom),
    );
  await expect.poll(bottomGap).toBe(0);
  await page.evaluate(() => {
    const original = HTMLFormElement.prototype.submit;
    HTMLFormElement.prototype.submit = function () {
      HTMLFormElement.prototype.submit = original;
      const space = document.createElement("div");
      space.style.cssText = "position:absolute;top:100%;height:44px;width:1px";
      document.body.append(space);
      window.scrollTo(0, 44);
      const nav = document.querySelector('[role="tablist"]');
      window.handoff = {
        gap: Math.round(innerHeight - nav.getBoundingClientRect().bottom),
        formBoxes: this.getClientRects().length,
      };
      space.id = "handoff-space";
      // Simulate dismissing the browser sheet without leaving the app.
    };
  });
  await button("Open Snowpack").click();
  await expect.poll(() => page.evaluate(() => window.handoff)).toBeTruthy();
  expect(await page.evaluate(() => window.handoff)).toEqual({
    gap: 0,
    formBoxes: 0,
  });
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  await expect.poll(bottomGap).toBe(0);
  await page.evaluate(() => document.getElementById("handoff-space").remove());
  await button("Open Snowpack").click();
  await expect(
    page.getByRole("heading", { name: "My Snowpack" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Glacier" })).toBeVisible();
  await page.getByText("Back to AIP", { exact: false }).click();
  await expect(button("Open Snowpack")).toBeVisible();
  for (const [width, height] of [
    [390, 760],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect.poll(bottomGap).toBe(0);
  }
  for (const name of ["Forecast", "Map", "Resorts", "Profile"]) {
    const tab = menu.getByRole("tab", { name, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect.poll(bottomGap).toBe(0);
  }
  // Synthetic location, held only by the local fixture.
  db.exec(
    "INSERT INTO riders(subject,nickname) VALUES('second','Lake'); INSERT INTO links(sender,recipient,state) VALUES(1,2,'friends')",
  );
  await page.evaluate(() => {
    window.requestsForPosition = 0;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition(done) {
          window.requestsForPosition++;
          done({
            timestamp: Date.now(),
            coords: { latitude: 34.035, longitude: 74.367, accuracy: 12 },
          });
        },
      },
    });
  });
  await menu.getByRole("tab", { name: "Map" }).click();
  await button("Snowpack map").click();
  await button("Lake · Friend · #2").click();
  await button("Review sharing").click();
  expect(await page.evaluate(() => window.requestsForPosition)).toBe(0);
  await button("Confirm GPS sharing").click();
  await expect(button("Stop GPS sharing")).toBeVisible();
  expect(await page.evaluate(() => window.requestsForPosition)).toBe(1);
  expect(db.prepare("SELECT COUNT(*) n FROM viewers").get().n).toBe(1);
  await button("Stop GPS sharing").click();
  await expect(button("Stop GPS sharing")).toHaveCount(0);
  expect(db.prepare("SELECT COUNT(*) n FROM fixes").get().n).toBe(0);
  // Live mode must stop when the map is hidden, without a second tap.
  await button("Lake · Friend · #2").click();
  await button("1 hour").click();
  await button("Review sharing").click();
  await button("Confirm GPS sharing").click();
  await expect(page.getByText(/Sharing while Map is visible/)).toBeVisible();
  expect(db.prepare("SELECT once_only FROM fixes").get().once_only).toBe(0);
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pagehide")),
  );
  await expect
    .poll(() => db.prepare("SELECT COUNT(*) n FROM fixes").get().n)
    .toBe(0);
  await expect(button("Snowpack map")).toBeVisible();
  await menu.getByRole("tab", { name: "Profile" }).click();
  await button("Sign out everywhere").click();
  await expect(button("Sign in or create account")).toBeVisible();
  expect(db.prepare("SELECT * FROM devices").all()).toHaveLength(0);
  expect(db.prepare("SELECT * FROM sessions").all()).toHaveLength(0);
  await expect(page.getByText("Glacier", { exact: true })).toBeVisible();
});
