import { buildPushPayload } from "@block65/webcrypto-web-push";
import { forecastURL, parsePair, indiaTime } from "../src/data/weather.ts";
import { resorts, ids } from "../src/data/resorts.ts";
import { valid, keys, evaluate, summary } from "../src/data/alerts.ts";

export const schema = [
  `CREATE TABLE IF NOT EXISTS subscribers (
    owner TEXT PRIMARY KEY, endpoint TEXT UNIQUE NOT NULL, keys TEXT NOT NULL,
    resort TEXT NOT NULL, rules TEXT NOT NULL, expires INTEGER NOT NULL,
    checked INTEGER DEFAULT 0, notified INTEGER DEFAULT 0, morning TEXT DEFAULT ''
  ) WITHOUT ROWID`,
  "CREATE TABLE IF NOT EXISTS forecasts (resort TEXT PRIMARY KEY, expires INTEGER, payload TEXT) WITHOUT ROWID",
];
const site = "https://alpineindiaproject.com";
const headers = {
  "Access-Control-Allow-Origin": site, "Cache-Control": "no-store",
  "Content-Type": "text/plain", "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};
const reply = (status, text = null) => new Response(text, { status, headers });
const day = 86400000;
const halfHour = 1800000;
export function allowed(endpoint) {
  return typeof endpoint === "string" && endpoint.length <= 1500 &&
    /^https:\/\/(?:fcm\.googleapis\.com\/(?:fcm\/send|wp)\/|web\.push\.apple\.com\/|updates\.push\.services\.mozilla\.com\/wpush\/v[12]\/)[A-Za-z0-9_:=.-]{12,}$/.test(endpoint);
}
function vapid(env) {
  const { x, y, d } = JSON.parse(env.VAPID);
  const raw = part => atob(part.replaceAll("-", "+").replaceAll("_", "/") + "=");
  const publicKey = btoa("\x04" + raw(x) + raw(y)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return { subject: site, publicKey, privateKey: d };
}
async function manage(request, env) {
  const url = new URL(request.url);
  if (url.protocol !== "https:" || url.search || request.headers.get("Origin") !== site) return reply(403);
  if (request.method === "GET" && url.pathname === "/key") {
    return reply(200, vapid(env).publicKey);
  }
  if (request.method !== "POST" || !["/save", "/remove"].includes(url.pathname)) return reply(404);
  const size = Number(request.headers.get("Content-Length"));
  if (!(size > 0 && size <= 3000) || request.headers.get("Content-Type")?.split(";")[0] !== "text/plain") return reply(400);
  const input = await request.json().catch(() => null);
  if (typeof input?.secret !== "string" || !/^[a-f0-9]{64}$/.test(input.secret)) return reply(400);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input.secret));
  const owner = btoa(String.fromCharCode(...new Uint8Array(digest)));
  const db = env.DB;
  if (url.pathname === "/remove") {
    await db.prepare("DELETE FROM subscribers WHERE owner=?").bind(owner).run();
    return reply(204);
  }
  const { id, rules, subscription: sub } = input;
  if (!ids.includes(id) || !valid(rules) || !keys.some(k => rules[k] !== null) ||
      !allowed(sub?.endpoint) || typeof sub.keys?.p256dh !== "string" || typeof sub.keys?.auth !== "string" ||
      !/^B[\w-]{86}$/.test(sub.keys.p256dh) || !/^[\w-]{22}$/.test(sub.keys.auth)) return reply(400);
  const { p256dh, auth } = sub.keys;
  const expires = Date.now() + 90 * day;
  // Cap the free pilot. Only a device holding its random management secret can change its record.
  const result = await db.prepare(`INSERT INTO subscribers(owner,endpoint,keys,resort,rules,expires)
    SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM subscribers WHERE resort=? AND owner<>?) < 20
    AND NOT EXISTS (SELECT 1 FROM subscribers WHERE endpoint=? AND owner<>?)
    ON CONFLICT(owner) DO UPDATE SET endpoint=excluded.endpoint, keys=excluded.keys,
    resort=excluded.resort, rules=excluded.rules, expires=excluded.expires`)
    .bind(owner, sub.endpoint, JSON.stringify({p256dh, auth}), id, JSON.stringify(rules), expires,
      id, owner, sub.endpoint, owner).run();
  return result.meta.changes ? reply(200, String(expires)) : reply(409);
}

export function payload(row, pair, now) {
  const rules = JSON.parse(row.rules);
  const report = rules.upper ? pair.upper : pair.resort;
  const { active, matches } = evaluate(rules, report, now);
  if (!active) return null;
  const local = indiaTime(now);
  const date = local.slice(0, 10);
  const morning = rules.morning === Number(local.slice(11, 13)) && row.morning !== date;
  const alert = matches.length && now - row.notified >= 6 * 3600000;
  if (!morning && !alert) return null;
  const text = morning ? summary(report) : matches.join(" · ");
  if (!text) return null;
  return {
    morning: morning ? date : row.morning,
    notified: alert ? now : row.notified,
    message: {
      title: resorts[row.resort].name + (rules.upper ? " · Upper lift" : " · Resort") + (morning ? " · Morning" : ""),
      body: "Model " + report.asOf + " IST · " + text + " · Open-Meteo",
      id: row.resort, expires: report.expires,
    },
  };
}
async function forecast(db, id, now) {
  const cached = await db.prepare("SELECT payload FROM forecasts WHERE resort=? AND expires>?").bind(id,now).first();
  if (cached) return JSON.parse(cached.payload);
  const response = await fetch(forecastURL(resorts[id]), { redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Error("Forecast unavailable");
  const pair = parsePair(await response.json(), resorts[id], Date.now());
  const snapshot = ({past,next,gust,low,expires,received,temperature,depth,asOf}) =>
    ({past,next,gust,low,expires,received,temperature,depth,asOf});
  const data = { resort: snapshot(pair.resort), upper: pair.upper && snapshot(pair.upper) };
  await db.prepare("INSERT OR REPLACE INTO forecasts VALUES (?,?,?)")
    .bind(id, pair.resort.expires, JSON.stringify(data)).run();
  return data;
}
export async function deliver(row, pair, env, stamp, send = fetch) {
  const now = Date.now();
  const item = payload(row, pair, now);
  let notified = row.notified, morning = row.morning;
  if (item && allowed(row.endpoint)) {
    try {
      const ttl = Math.floor((item.message.expires - Date.now()) / 1000);
      if (ttl <= 0) return;
      const request = await buildPushPayload({ data: item.message, options: { ttl } },
        { endpoint: row.endpoint, keys: JSON.parse(row.keys), expirationTime: null }, vapid(env));
      const result = await send(row.endpoint, { ...request, headers: new Headers(request.headers),
        redirect: "error", signal: AbortSignal.timeout(8000) });
      if ([404,410].includes(result.status)) {
        await env.DB.prepare("DELETE FROM subscribers WHERE owner=? AND endpoint=?").bind(row.owner,row.endpoint).run();
        return;
      }
      if (result.ok) ({notified, morning} = item);
    } catch { /* A failed push never exposes a subscription or blocks the next recipient. */ }
  }
  await env.DB.prepare("UPDATE subscribers SET checked=?,notified=?,morning=? WHERE owner=? AND expires=?")
    .bind(stamp, notified, morning, row.owner, row.expires).run();
}

export default {
  async fetch(request,env) {
    try { return await manage(request,env); } catch { return reply(503); }
  },
  async scheduled(event,env) {
    const now = Date.now();
    const stamp = Math.floor(now / halfHour) * halfHour;
    const id = ids[Math.floor(event.scheduledTime / 120000) % ids.length];
    const db = env.DB;
    await db.prepare("DELETE FROM subscribers WHERE expires<=?").bind(now).run();
    const { results } = await db.prepare(
      "SELECT * FROM subscribers WHERE resort=? AND checked<? ORDER BY checked LIMIT 5"
    ).bind(id,stamp).all();
    if (!results.length) return;
    let data;
    try { data = await forecast(db,id,now); } catch { return; }
    await Promise.all(results.map(row => deliver(row, data, env, stamp)));
  },
};
