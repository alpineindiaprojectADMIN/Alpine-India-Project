import test from "node:test";
import assert from "node:assert/strict";
import {
  action,
  contacts,
  cleanup,
  cutoff,
  day,
  digest,
  random,
  minute,
} from "../snowpack/data.mjs";
import { handle } from "../snowpack/worker.mjs";
import { fixture, origin } from "./fixtures/snowpack.mjs";

const now = Date.parse("2026-12-31T09:30:00+05:30");
const post = (data, cookie = "", source = origin) => {
  const body = new URLSearchParams(data).toString();
  return new Request(origin + "/", {
    method: "POST",
    body,
    headers: {
      cookie,
      origin: source,
      "Content-Type": "application/x-www-form-urlencoded",
      "Content-Length": String(body.length),
    },
  });
};
test("Google sign-in validates the browser challenge and audience, creates once and revokes sessions", async () => {
  const { db, env, publicKey, sign } = await fixture();
  const run = (req, time = now) => handle(req, env, time, publicKey);
  const begin = { action: "begin", consent: "yes", pilot: "example" };
  const get = (cookie) => new Request(origin + "/", { headers: { cookie } });
  assert.equal((await run(post({ ...begin, pilot: "wrong" }))).status, 403);
  assert.equal((await run(post(begin, "", "https://example.org"))).status, 403);
  assert.equal((await run(post({ ...begin, consent: "" }))).status, 403);
  assert.equal(
    (await handle(get(""), { ...env, GOOGLE_CLIENT_ID: "" })).status,
    503,
  );
  const cookie = (res) => res.headers.get("set-cookie").split(";")[0];
  const sessions = [];
  const unissued = now + "." + random();
  const credential = await sign(await digest(unissued));
  assert.equal(
    (
      await run(
        post({ action: "google", credential }, "__Host-attempt=" + unissued),
      )
    ).status,
    403,
  );
  for (let i = 0; i < 2; i++) {
    const start = await run(post(begin));
    const nonce = (await start.text()).match(/data-nonce="(.*?)"/)[1];
    const submit = async (credential, jar = cookie(start), time = now) =>
      run(post({ action: "google", credential }, jar), time);
    const valid = await sign(nonce);
    assert.equal((await submit(valid, "")).status, 403);
    assert.equal(
      (await submit(valid, cookie(start), now + 6 * minute)).status,
      403,
    );
    assert.equal((await submit(await sign("wrong"))).status, 403);
    assert.equal(
      (await submit(await sign(nonce, "demo", "wrong"))).status,
      403,
    );
    const result = await submit(valid);
    assert.equal(result.status, 303);
    assert.match(
      result.headers.get("set-cookie"),
      /HttpOnly; Secure; Path=\/; SameSite=Lax/,
    );
    sessions.push(cookie(result));
    assert.equal((await submit(valid)).status, 403);
  }
  const users = db.prepare("SELECT * FROM riders").all();
  assert.equal(users.length, 1);
  assert.doesNotMatch(JSON.stringify(users), /demo|Private fixture|unused/);
  const doc = await (await run(get(sessions[0]))).text();
  const csrf = doc.match(/name="csrf" value="(.*?)"/)[1];
  assert.equal(
    (await run(post({ action: "logout", csrf }, sessions[1]))).status,
    403,
  );
  assert.equal(
    (await run(post({ action: "logout", csrf }, sessions[0]))).status,
    303,
  );
  assert.match(
    await (await run(get(sessions[1]))).text(),
    /Continue to Google/,
  );
});

test("Only explicitly accepted friends can see a directed, expiring check-in or wave", async () => {
  const {
    db,
    env: { DB },
  } = await fixture();
  const a = { id: 1, nickname: "Ridge" },
    b = { id: 2, nickname: "Pine" },
    c = { id: 3, nickname: "Lake" };
  for (const r of [a, b, c])
    db.prepare("INSERT INTO riders(subject,nickname) VALUES(?,?)").run(
      String(r.id),
      r.nickname,
    );
  const doIt = (r, op, data = {}, time = now) =>
    action(DB, r, new URLSearchParams({ action: op, ...data }), time);
  const see = (r, time = now) => contacts(DB, r.id, time);
  const { code } = await doIt(a, "invite");
  assert.equal(await doIt(b, "join", { code }), true);
  assert.equal(await doIt(c, "join", { code }), false);
  const link = (await see(a))[0].id;
  const share = { link, consent: "yes", area: "gulmarg" };
  assert.equal(await doIt(b, "accept", { link }), false);
  assert.equal(await doIt(a, "share", share), false);
  assert.equal(await doIt(a, "accept", { link }), true);
  assert.equal((await see(b))[0].visiting, null);
  assert.equal(await doIt(c, "wave", { link }), false);
  assert.equal(await doIt(c, "share", share), false);
  assert.equal(await doIt(a, "share", { link, area: "auli" }), false);
  assert.equal(
    await doIt(a, "share", { ...share, area: "coordinates" }),
    false,
  );
  assert.equal(await doIt(a, "share", share), true);
  assert.equal((await see(b))[0].visiting, "gulmarg");
  assert.equal((await see(a))[0].visiting, null);
  assert.deepEqual(await see(c), []);
  assert.equal(await doIt(b, "wave", { link }), true);
  assert.equal(await doIt(b, "wave", { link }), false);
  assert.ok((await see(a))[0].waved);
  assert.equal((await see(a, now + 30 * minute))[0].waved, null);
  assert.equal(await doIt(a, "stop", { link }), true);
  assert.equal((await see(b))[0].visiting, null);
  const end = Date.parse("2026-12-31T18:00:00+05:30");
  assert.equal(cutoff(now), end);
  assert.equal(await doIt(a, "share", share), true);
  assert.equal((await see(b, end))[0].visiting, null);
  assert.equal(await doIt(a, "share", share, end), false);
  await cleanup(DB, end);
  assert.equal(
    db.prepare("SELECT area FROM signals WHERE rider=1").get().area,
    null,
  );
  assert.equal(await doIt(a, "block", { link }, now + day), true);
  assert.deepEqual(await see(b, now + day), []);
  assert.equal(await doIt(b, "remove", { link }, now + day), false);
  assert.equal(await doIt(b, "wave", { link }, now + day), false);
  assert.equal(
    await doIt(a, "delete", { confirm: "delete" }, now + day),
    "signed-out",
  );
  assert.equal(db.prepare("SELECT count(*) AS n FROM links").get().n, 0);
});

test("Old or cancelled invites are unusable, pending requests expire and hidden connections stay private", async () => {
  const {
    db,
    env: { DB },
  } = await fixture();
  const a = { id: 1, nickname: "Ridge" },
    b = { id: 2, nickname: "Pine" };
  for (const r of [a, b])
    db.prepare("INSERT INTO riders(subject,nickname) VALUES(?,?)").run(
      String(r.id),
      r.nickname,
    );
  const doIt = (r, op, data = {}, time = now) =>
    action(DB, r, new URLSearchParams({ action: op, ...data }), time);
  const old = await doIt(a, "invite");
  assert.equal(await doIt(b, "join", old, now + 15 * minute), false);
  await doIt(a, "cancel");
  assert.equal(await doIt(b, "join", old), false);
  assert.equal(await doIt(b, "join", await doIt(a, "invite")), true);
  assert.equal(await doIt(a, "accept", { link: 1 }, now + day), false);
  assert.deepEqual(await contacts(DB, a.id, now + day), []);
  await cleanup(DB, now + day);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM links").get().n, 0);
});
