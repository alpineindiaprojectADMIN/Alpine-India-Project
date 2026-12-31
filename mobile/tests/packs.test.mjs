import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixtures/snowpack.mjs";
import { action, cleanup, minute, day } from "../snowpack/data.mjs";
import { groupAction, groupView } from "../snowpack/groups.mjs";
import { locate } from "../snowpack/location.mjs";
const now = Date.parse("2026-12-31T04:00:00Z");
async function setup() {
  const {
    db,
    env: { DB },
  } = await fixture();
  for (let id = 1; id <= 4; id++) {
    db.prepare("INSERT INTO riders(subject,nickname) VALUES(?,?)").run(
      "test" + id,
      "Rider" + id,
    );
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      "key" + id,
      id,
      now + day,
    );
  }
  const doIt = (id, op, fields = {}, at = now) =>
    groupAction(
      DB,
      id,
      new URLSearchParams({ pack: 1, action: op, ...fields }),
      at,
    );
  const gps = (id, op, fields = {}, at = now) =>
    locate(
      DB,
      { id, session: "key" + id, expires: now + day },
      { op: "gps-" + op, ...fields },
      at,
    );
  const view = (id) => groupView(DB, id, now, "demo");
  const join = async (id) => {
    assert.ok(await doIt(id, "pack-request"));
    const { n } = db.prepare("SELECT id n FROM members WHERE rider=?").get(id);
    assert.ok(await doIt(1, "pack-approve", { target: n }));
  };
  return { db, DB, doIt, view, gps, join };
}
const trip = {
  meeting: "Base ticket office",
  time: "2027-01-01T09:30",
  area: "auli",
  capacity: 2,
};
test("Private pack requires a valid single-use invite, explicit approval and owner permissions", async () => {
  const { doIt, view, DB } = await setup();
  assert.ok(!(await doIt(1, "pack-new", { name: "<test>" })));
  assert.ok(await doIt(1, "pack-new", { name: "Morning group" }));
  assert.doesNotMatch(await view(2), /Morning group/);
  assert.ok(!(await doIt(2, "pack-request")));
  assert.ok(!(await doIt(2, "pack-invite")));
  const { packCode: code } = await doIt(1, "pack-invite");
  assert.ok(await doIt(2, "pack-code", { code }));
  assert.ok(!(await doIt(3, "pack-code", { code })));
  assert.ok(!(await doIt(2, "pack-approve", { target: 2 })));
  assert.ok(!(await doIt(2, "trip-new", trip)));
  assert.ok(!(await doIt(1, "pack-approve", { target: 2 }, now + day)));
  assert.ok(await doIt(1, "pack-approve", { target: 2 }));
  assert.match(await view(2), /Rider1/);
  assert.ok(!(await doIt(2, "pack-visibility", { public: "yes" })));
  assert.ok(await doIt(1, "pack-visibility", { public: "yes" }));
  assert.match(await view(3), /Morning group/);
  assert.doesNotMatch(await view(3), /Rider1|Rider2/);
  assert.ok(await doIt(3, "pack-request"));
  assert.ok(await doIt(1, "pack-visibility"));
  assert.ok(!(await doIt(1, "pack-approve", { target: 3 })));
  assert.ok(!(await doIt(1, "pack-leave")));
  assert.ok(!(await doIt(2, "pack-delete", { confirm: "yes" })));
  await cleanup(DB, now + day);
  assert.ok(await doIt(1, "pack-delete", { confirm: "yes" }));
});
test("Trips protect meeting places, enforce IST dates and capacity, remove departed members", async () => {
  const { db, doIt, view, join } = await setup();
  await doIt(1, "pack-new", { name: "Team", public: "yes" });
  await join(2);
  await join(3);
  for (const change of [
    { meeting: "<script>" },
    { time: "2026-02-30T10:00" },
    { capacity: 1 },
    { area: "bad" },
  ])
    assert.ok(!(await doIt(2, "trip-new", { ...trip, ...change })));
  assert.ok(await doIt(2, "trip-new", trip));
  assert.match(await view(3), /Base ticket office/);
  assert.doesNotMatch(await view(4), /Base ticket office/);
  const t = { target: 1 };
  assert.ok(!(await doIt(4, "trip-join", t)));
  assert.ok(!(await doIt(2, "trip-join", t)));
  assert.ok(await doIt(1, "trip-join", t));
  assert.ok(!(await doIt(3, "trip-join", t)));
  assert.ok(await doIt(1, "trip-leave", t));
  assert.ok(await doIt(3, "trip-join", t));
  assert.ok(!(await doIt(3, "trip-cancel", t)));
  assert.ok(await doIt(1, "pack-remove", { target: 3 }));
  assert.equal(db.prepare("SELECT count(*) n FROM riders_joined").get().n, 0);
  assert.ok(await doIt(2, "pack-leave"));
  assert.equal(db.prepare("SELECT count(*) n FROM trips").get().n, 0);
});
const fix = {
  area: "gulmarg",
  lat: 34.035,
  lon: 74.367,
  accuracy: 28,
  measured: now,
};
test("GPS is a fixed audience, revoked on leave and block, and never inherited by a new member", async () => {
  const { db, DB, doIt, gps, join } = await setup();
  await doIt(1, "pack-new", { name: "Test group", public: "yes" });
  await join(2);
  const key = (await gps(1, "list")).choices[0].key;
  const start = { ...fix, targets: [key], consent: true, duration: "once" };
  for (const changes of [
    { consent: false },
    { targets: ["m1-3"] },
    { accuracy: 220 },
    { measured: now - 60000 },
    { lat: 0 },
    { duration: "forever" },
  ])
    assert.ok(!(await gps(1, "start", { ...start, ...changes })));
  assert.ok(await gps(1, "start", start));
  await join(3);
  assert.equal((await gps(2, "list")).pins.length, 1);
  assert.equal((await gps(3, "list")).pins.length, 0);
  assert.equal((await gps(2, "list", {}, now + 15 * minute)).pins.length, 0);
  await doIt(2, "pack-leave");
  await join(2);
  assert.equal((await gps(2, "list")).pins.length, 0);
  await gps(1, "stop");
  db.exec("INSERT INTO links(sender,recipient,state) VALUES(1,2,'friends')");
  assert.ok(await gps(1, "start", { ...start, targets: ["f1"] }));
  assert.equal((await gps(2, "list")).pins.length, 1);
  await action(
    DB,
    { id: 2, nickname: "Rider2" },
    new URLSearchParams({ action: "block", link: 1 }),
    now,
  );
  assert.equal((await gps(2, "list")).pins.length, 0);
  assert.ok(
    !(await gps(1, "list")).choices.some((c) => c.label.includes("Rider2")),
  );
  await cleanup(DB, now + 16 * minute);
  assert.equal(db.prepare("SELECT count(*) n FROM fixes").get().n, 0);
});
test("Only current session can refresh the last point, stops cannot be undone by late updates", async () => {
  const { db, gps, DB } = await setup();
  db.exec("INSERT INTO links(sender,recipient,state) VALUES(1,2,'friends')");
  const start = { ...fix, targets: ["f1"], consent: true, duration: "15" };
  const { ticket } = await gps(1, "start", start);
  const next = { ...fix, ticket, measured: now + minute, lat: 34.033 };
  assert.ok(!(await gps(1, "update", next)));
  assert.ok(
    !(await gps(1, "update", { ...next, ticket: "wrong" }, now + minute)),
  );
  assert.ok(await gps(1, "update", next, now + minute));
  assert.equal((await gps(2, "list", {}, now + minute)).pins[0].lat, next.lat);
  assert.equal((await gps(2, "list", {}, now + 3 * minute)).pins.length, 0);
  await gps(1, "stop");
  assert.ok(
    !(await gps(
      1,
      "update",
      { ...next, measured: now + 2 * minute },
      now + 2 * minute,
    )),
  );
  await gps(1, "start", start);
  await action(DB, { id: 1 }, new URLSearchParams({ action: "hide" }), now);
  assert.equal((await gps(2, "list")).pins.length, 0);
  assert.ok(await gps(1, "start", start));
  await action(DB, { id: 1 }, new URLSearchParams({ action: "logout" }), now);
  assert.equal(db.prepare("SELECT count(*) n FROM fixes").get().n, 0);
});

test("Only an owner can allow direct entry before recruiting, and going private revokes it", async () => {
  const { doIt, view } = await setup();
  await doIt(1, "pack-new", { name: "Open test", public: "yes" });
  assert.ok(!(await doIt(2, "pack-enter")));
  assert.ok(!(await doIt(2, "pack-open")));
  assert.ok(await doIt(1, "pack-open"));
  assert.match(await view(2), /Join public pack/);
  assert.ok(await doIt(2, "pack-enter"));
  assert.match(await view(2), /Rider1/);
  await doIt(1, "pack-visibility");
  assert.ok(!(await doIt(3, "pack-enter")));
  await doIt(1, "pack-visibility", { public: "yes" });
  assert.ok(!(await doIt(1, "pack-open")));
  assert.ok(!(await doIt(3, "pack-enter")));
});
