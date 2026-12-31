import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import worker, { schema } from "../metrics/worker.mjs";

function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec(schema);
  const auth = "Basic " + Buffer.from("test:example").toString("base64");
  const env = {
    DASHBOARD_HASH: createHash("sha256").update(auth).digest("hex"),
    DB: {
      prepare(sql) {
        const query = db.prepare(sql);
        return { bind: (...args) => ({
          run: () => query.run(...args),
          all: () => ({ results: query.all(...args) }),
        }) };
      },
      batch: statements => statements.map(s => s.run()),
    },
  };
  const call = (path, options) => worker.fetch(new Request("https://example.org" + path, options), env);
  const post = (body, headers = {}) => call("/event", {
    method: "POST", body, headers: { Origin: "https://alpineindiaproject.com", "Content-Length": String(body.length), ...headers },
  });
  return { db, auth, call, post, env };
}

test("aggregate only fixed counters and prune expired days", async () => {
  const { db, post, env } = fixture();
  for (const code of ["open,android,v0.8.0","open,ios,v0.1.0,daily,returning,monthly,standalone,first","open,other,v0.4.0",
    "open,android,v0.3.0,daily,monthly","map","map","forecast","ride","installed","useful","improve","bug","auli","solang","gulmarg"]) {
    assert.equal((await post(code)).status, 204);
  }
  db.exec("INSERT INTO totals VALUES('2020-01-01','open',100)");
  await worker.scheduled({},env);
  const totals = Object.fromEntries(db.prepare("SELECT metric,SUM(hits) AS hits FROM totals GROUP BY metric").all().map(r => [r.metric,r.hits]));
  assert.equal(totals.open,4);
  assert.equal(totals["v0.8.0"],1);
  assert.equal(totals["v0.3.0"],1);
  assert.equal(totals["v0.1.0"],1);
  assert.equal(totals["v0.4.0"],1);
  assert.equal(totals.daily,2);
  assert.equal(totals.first,1);
  assert.equal(totals.map,2);
  assert.deepEqual(db.prepare("PRAGMA table_info(totals)").all().map(row => row.name), ["day","metric","hits"]);
});

test("reject foreign sites, privacy signals, malformed inputs and free text", async () => {
  const { db, post, call } = fixture();
  for (const code of ["","help","map,map","open,ios,v0.1.0,first","bug:details","x".repeat(81),"map\n","auli,forecast"]) {
    assert.ok((await post(code)).status >= 400);
  }
  for (const headers of [{ Origin: "https://example.org" }, { DNT: "1" }, { "Sec-GPC": "1" },
    { "Content-Type": "application/json" }, { "Content-Length": "0" }]) {
    assert.ok((await post("ride", headers)).status >= 400);
  }
  assert.equal((await call("/event")).status,404);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM totals").get().n,0);
});

test("dashboard fails closed and never caches results", async () => {
  const { auth, call, env, post } = fixture();
  await post("open,ios,v0.1.0,daily,monthly,standalone,first");
  const get = value => call("/dashboard", { headers: { Authorization: value } });
  assert.equal((await call("/dashboard")).status,401);
  assert.equal((await get("Basic example")).status,401);
  const res = await get(auth);
  assert.equal(res.status,200);
  assert.equal(res.headers.get("Cache-Control"),"no-store");
  assert.equal(res.headers.get("Access-Control-Allow-Origin"),null);
  assert.match(await res.text(), /<b>1<\/b>Active today/);
  delete env.DASHBOARD_HASH;
  assert.equal((await get(auth)).status,401);
});
