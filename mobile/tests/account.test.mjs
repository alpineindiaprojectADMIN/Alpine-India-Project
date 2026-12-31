import test from "node:test";
import assert from "node:assert/strict";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { emailAction } from "../snowpack/email.mjs";
import { day, minute, random, digest } from "../snowpack/data.mjs";
import {
  accountOrigin,
  appOrigin,
  confirmDevice,
} from "../snowpack/device.mjs";
import { handle } from "../snowpack/worker.mjs";
import { fixture } from "./fixtures/snowpack.mjs";

const now = Date.now();
async function provider() {
  const { env, db } = await fixture();
  env.FIREBASE_KEY = random();
  const record = {
    localId: random(),
    email: [random(6), "example.invalid"].join("@"),
    emailVerified: false,
    passwordUpdatedAt: 1,
  };
  const calls = [];
  const send = async (_, method, body) => {
    calls.push(body.requestType ?? method);
    return method === "lookup" ? { users: [record] } : { idToken: random() };
  };
  const run = (action, me = null, extra = {}) =>
    emailAction(
      env,
      new URLSearchParams({
        action,
        email: record.email,
        password: random(),
        ...extra,
      }),
      me,
      now,
      send,
    );
  return { env, db, calls, run, record };
}

test("Pilot and consent gate email operations before any provider call", async () => {
  const { env } = await provider();
  for (const action of ["register", "login", "resend", "reset"]) {
    for (const fields of [
      { pilot: "example" },
      { consent: "yes", pilot: "wrong" },
    ]) {
      const req = new Request(accountOrigin + "/", {
        method: "POST",
        headers: { Origin: accountOrigin },
        body: new URLSearchParams({ action, ...fields }),
      });
      assert.equal((await handle(req, env)).status, 403);
    }
  }
});

test("Email registration, verification, reset and revocation use one verified identity", async () => {
  const { db, record, calls, run } = await provider();
  await run("register", null, { password: "" });
  assert.equal(calls.length, 0);
  await run("register");
  await run("register");
  assert.deepEqual(calls, ["signUp", "VERIFY_EMAIL"]);
  await run("resend");
  assert.equal(calls.at(-1), "VERIFY_EMAIL");
  assert.equal((await run("login")).id, undefined);
  assert.equal(db.prepare("SELECT * FROM riders").all().length, 0);
  record.emailVerified = true;
  const { id } = await run("login");
  assert.ok(id);
  assert.equal((await run("login")).id, id);
  assert.equal(
    (await run("login", null, { email: "other-" + record.email })).id,
    undefined,
  );
  record.disabled = true;
  assert.equal((await run("login")).id, undefined);
  record.disabled = false;
  const saved = JSON.stringify(
    db
      .prepare(
        "SELECT * FROM riders JOIN passwords ON riders.id=passwords.rider",
      )
      .all(),
  );
  assert.ok(!saved.includes(record.email) && !saved.includes(record.localId));
  db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(random(), id, now + day);
  await run("reset", null, { password: "" });
  assert.equal(calls.at(-1), "PASSWORD_RESET");
  const sessions = () => db.prepare("SELECT * FROM sessions").all().length;
  assert.equal(sessions(), 1);
  record.passwordUpdatedAt++;
  assert.equal((await run("login")).id, id);
  assert.equal(sessions(), 0);
});

test("Linking requires a recent Google session and verification, and preserves the original rider", async () => {
  const { db, record, run, calls } = await provider();
  db.exec(
    "INSERT INTO riders(subject,nickname) VALUES('first','Glacier'),('second','Snow')",
  );
  const me = { id: 1, expires: now + 7 * day };
  assert.ok(!(await run("link", me)).linked);
  record.emailVerified = true;
  assert.ok(
    !(await run("link", { ...me, expires: me.expires - 11 * minute })).linked,
  );
  assert.ok((await run("link", me)).linked);
  assert.ok(!(await run("link", { ...me, id: 2 })).linked);
  assert.equal((await run("login")).id, me.id);
  assert.equal(
    db.prepare("SELECT nickname FROM riders WHERE id=1").get().nickname,
    "Glacier",
  );
  assert.ok(!(await run("delete", { id: 2 }, { confirm: "delete" })).remove);
  assert.ok(!(await run("delete", me)).remove);
  assert.ok((await run("delete", me, { confirm: "delete" })).remove);
  assert.equal(calls.at(-1), "delete");
});

test("Device approval binds signed requests to the site, operation, time and session", async () => {
  const { env, db } = await fixture();
  const { publicKey, privateKey } = await generateKeyPair("ES256");
  const jwk = await exportJWK(publicKey);
  const sign = (op, path = "/device") =>
    new SignJWT({ op })
      .setProtectedHeader({ alg: "ES256", typ: "aip-device+jwt", jwk })
      .setIssuedAt(Math.floor(now / 1000))
      .setExpirationTime(Math.floor(now / 1000) + 90)
      .setJti(crypto.randomUUID())
      .setIssuer(appOrigin)
      .setAudience(accountOrigin + path)
      .sign(privateKey);
  const post = (proof, path = "/device", origin = appOrigin, time = now) =>
    handle(
      new Request(accountOrigin + path, {
        method: "POST",
        headers: { Origin: origin },
        body: new URLSearchParams({ proof }),
      }),
      env,
      time,
    );
  assert.equal((await post(await sign("read"))).status, 401);
  const start = await post(await sign("connect", "/connect"), "/connect");
  assert.equal(start.status, 303);
  const key = start.headers.get("set-cookie").split(";")[0].split("=")[1];
  const session = random();
  db.exec("INSERT INTO riders(subject) VALUES('first')");
  db.prepare("INSERT INTO sessions VALUES(?,1,?)").run(
    await digest(session),
    now + day,
  );
  assert.equal(await confirmDevice(env.DB, key, random(), now), false);
  assert.equal(await confirmDevice(env.DB, key, session, now), true);
  const read = await sign("read");
  assert.equal((await post(read, "/open")).status, 403);
  assert.equal(
    (await post(read, "/device", "https://example.org")).status,
    403,
  );
  assert.equal(
    (await post(read, "/device", appOrigin, now + 2 * minute)).status,
    403,
  );
  assert.equal((await post(read)).status, 200);
  assert.equal((await post(read)).status, 409);
  assert.equal((await post(await sign("logout"))).status, 200);
  assert.equal((await post(await sign("read"))).status, 401);
});

test("Email Worker sets a private session only after verification and deletes both records", async (t) => {
  const { env, record, db } = await provider();
  const methods = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const endpoint = new URL(url);
    assert.equal(endpoint.origin, "https://identitytoolkit.googleapis.com");
    assert.equal(init.method, "POST");
    const method = endpoint.pathname.split(":")[1];
    methods.push(method);
    return Response.json(
      method === "lookup" ? { users: [record] } : { idToken: random() },
    );
  });
  const post = (action, cookie = "", extra = {}) =>
    handle(
      new Request(accountOrigin + "/", {
        method: "POST",
        headers: { Origin: accountOrigin, cookie },
        body: new URLSearchParams({
          action,
          email: record.email,
          password: random(),
          pilot: env.PILOT_CODE,
          consent: "yes",
          ...extra,
        }),
      }),
      env,
      now,
    );
  assert.equal((await post("login")).headers.has("set-cookie"), false);
  record.emailVerified = true;
  const login = await post("login");
  assert.equal(login.status, 303);
  const header = login.headers.getSetCookie()[0];
  assert.match(
    header,
    /HttpOnly; Secure; Path=\/; SameSite=Lax; Max-Age=604800/,
  );
  const cookie = header.split(";")[0];
  const dashboard = await handle(
    new Request(accountOrigin + "/", { headers: { cookie } }),
    env,
    now,
  );
  const html = await dashboard.text();
  assert.ok(!html.includes(record.email));
  assert.match(html, /Email sign-in is linked/);
  const csrf = html.match(/name="csrf" value="([^"]+)"/)[1];
  assert.equal(
    (await post("delete", cookie, { confirm: "delete" })).status,
    403,
  );
  assert.equal(
    (await post("delete", cookie, { csrf, confirm: "delete" })).status,
    303,
  );
  assert.equal(methods.at(-1), "delete");
  for (const table of ["sessions", "riders", "passwords"]) {
    assert.equal(db.prepare("SELECT * FROM " + table).all().length, 0);
  }
});

test("Pilot email login rejects redirects without forwarding credentials", async (t) => {
  const { env, db, record } = await provider();
  const redirects = [];
  t.mock.method(globalThis, "fetch", async (_, options) => {
    redirects.push(options.redirect);
    return new Response(null, {
      status: 307,
      headers: { location: "https://example.invalid/" },
    });
  });
  const result = await emailAction(
    env,
    new URLSearchParams({
      action: "login",
      email: record.email,
      password: random(),
    }),
    null,
    now,
  );
  assert.deepEqual(redirects, ["manual"]);
  assert.match(result.message, /Could not sign in/);
  assert.equal(db.prepare("SELECT count(*) n FROM sessions").get().n, 0);
});
