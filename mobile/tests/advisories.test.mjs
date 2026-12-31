import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixtures/snowpack.mjs";
import {
  readCap,
  advisories,
  candidates,
  refreshAdvisories,
} from "../snowpack/advisories.mjs";
const id = "1000000000000001",
  second = "1000000000000002";
const url =
  "https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=";
const now = Date.parse("2026-12-31T05:00:00Z");
const xml = `<cap:alert xmlns:cap="urn:oasis:names:tc:emergency:cap:1.2"><cap:identifier>IN-${id}_1</cap:identifier><cap:sender>Test authority</cap:sender>
<cap:sent>2026-12-31T09:00:00+05:30</cap:sent><cap:scope>Public</cap:scope><cap:status>Actual</cap:status><cap:msgType>Alert</cap:msgType>
<cap:info><cap:language>en-IN</cap:language><cap:event>Avalanche</cap:event><cap:headline>Sample district notice for Baramulla</cap:headline>
<cap:area><cap:areaDesc>Baramulla</cap:areaDesc></cap:area><cap:effective>2026-12-31T10:00:00+05:30</cap:effective><cap:expires>2026-12-31T10:40:00+05:30</cap:expires></cap:info></cap:alert>`;
const link = (i) => `<a href="${url + i}">Baramulla</a>`;
test("Both RSS formats select only fixed NDMA endpoints and named districts", () => {
  assert.deepEqual(
    candidates(
      link(id) + link(id) + link(second).replace("Baramulla", "Elsewhere"),
    ),
    [id],
  );
  assert.deepEqual(
    candidates(
      "<item><link>" + url + id + "</link><title>Chamoli</title></item>",
    ),
    [id],
  );
  assert.deepEqual(
    candidates(link(id).replace("sachet.ndma.gov.in", "example.org")),
    [],
  );
  for (const [district, resort] of [
    ["Baramulla", "gulmarg"],
    ["Kullu", "solang"],
    ["Chamoli", "auli"],
  ]) {
    assert.deepEqual(
      readCap(xml.replaceAll("Baramulla", district), id).notice.resorts,
      [resort],
    );
  }
  for (const bad of [
    "<!DOCTYPE alert>" + xml,
    xml.replace("Public", "Private"),
    xml.replace("Actual", "Test"),
    xml.replace("expires", "invalid"),
    xml.replace(id, second),
  ])
    assert.throws(() => readCap(bad, id));
});
test("Official notices require effective dates, current coverage, ETag checks and cancellation handling", async () => {
  const {
    env: { DB },
  } = await fixture();
  let cancel = false;
  const fetcher = async (path, { headers }) => {
    if (path.endsWith(".xml"))
      return new Response(link(id) + (cancel ? link(second) : ""));
    if (path === url + second)
      return new Response(
        xml
          .replace(
            "Alert</cap:msgType>",
            "Cancel</cap:msgType><cap:references>test,IN-" +
              id +
              "_1,2026-12-31</cap:references>",
          )
          .replace(id, second),
      );
    if (headers["If-None-Match"]) return new Response(null, { status: 304 });
    return new Response(xml, { headers: { etag: "test" } });
  };
  await refreshAdvisories(DB, now, fetcher);
  assert.equal((await advisories(DB, now)).notices.length, 1);
  assert.equal((await advisories(DB, now + 600000)).notices.length, 0);
  assert.equal((await advisories(DB, now + 1200000)).checked, null);
  await refreshAdvisories(DB, now + 1, fetcher);
  assert.equal((await advisories(DB, now + 2)).notices.length, 1);
  cancel = true;
  await refreshAdvisories(DB, now + 3, fetcher);
  assert.equal((await advisories(DB, now + 4)).notices.length, 0);
  await refreshAdvisories(
    DB,
    now + 5,
    async () => new Response("unavailable", { status: 503 }),
  );
  assert.deepEqual(await advisories(DB, now + 6), {
    checked: null,
    partial: true,
    notices: [],
  });
});

test("Workers request the fixed source without following a redirect", async () => {
  const {
    env: { DB },
  } = await fixture();
  const calls = [];
  await refreshAdvisories(DB, now, async (source, options) => {
    calls.push([source, options.redirect]);
    return new Response(link(id), {
      status: 302,
      headers: { location: "https://example.org/" },
    });
  });
  assert.deepEqual(calls, [
    [
      "https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml",
      "manual",
    ],
  ]);
  assert.equal((await advisories(DB, now)).partial, true);
  assert.deepEqual((await advisories(DB, now)).notices, []);
});
