import { test, expect } from "@playwright/test";
import { fixture } from "./fixtures/snowpack.mjs";
import { handle } from "../snowpack/worker.mjs";
import { appOrigin, accountOrigin } from "../snowpack/device.mjs";
import { digest, day, random } from "../snowpack/data.mjs";

test.use({ serviceWorkers: "block", reducedMotion: "reduce" });
test("One device login restores Profile, favourites and Snowpack without exposing guest preferences", async ({
  page,
  context,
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
  await button("Open Snowpack").click();
  await expect(
    page.getByRole("heading", { name: "My Snowpack" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Glacier" })).toBeVisible();
  await page.getByText("Back to AIP", { exact: false }).click();
  await button("Sign out everywhere").click();
  await expect(button("Sign in or create account")).toBeVisible();
  expect(db.prepare("SELECT * FROM devices").all()).toHaveLength(0);
  expect(db.prepare("SELECT * FROM sessions").all()).toHaveLength(0);
  await expect(page.getByText("Glacier", { exact: true })).toBeVisible();
});
