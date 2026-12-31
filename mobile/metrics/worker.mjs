import { dashboard } from "./dashboard.mjs";

const site = "https://alpineindiaproject.com";
const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const cors = { ...headers, "Access-Control-Allow-Origin": site };
export const schema = `CREATE TABLE IF NOT EXISTS totals (
  day TEXT NOT NULL, metric TEXT NOT NULL, hits INTEGER NOT NULL,
  PRIMARY KEY(day,metric)
) WITHOUT ROWID`;
const indiaDay = (offset = 0) => new Date(Date.now() + 19800000 + offset * 86400000).toISOString().slice(0,10);
const empty = (status, extra = {}) => new Response(null, { status, headers: { ...headers, ...extra } });

// Only accept fixed codes. No caller-supplied dimensions, dates, counts or free text.
const action = /^(installed|map|forecast|ride|gulmarg|auli|solang|useful|improve|bug)$/;
const launch = /^open,(ios|android|other),v0\.[1348]\.0(,daily(,returning)?(,monthly)?)?(,standalone(,first)?)?$/;
async function record(request, db) {
  if (request.headers.get("Origin") !== site) return empty(403);
  if (request.headers.get("Sec-GPC") === "1" || request.headers.get("DNT") === "1") return empty(403, cors);
  if (request.headers.get("Content-Type")?.split(";")[0] !== "text/plain") return empty(415, cors);
  const size = Number(request.headers.get("Content-Length"));
  if (!Number.isInteger(size) || size < 1 || size > 80) return empty(413, cors);
  const code = await request.text();
  if (code.length !== size || !(action.test(code) || launch.test(code))) return empty(400, cors);
  const day = indiaDay();
  const increment = db.prepare(`INSERT INTO totals(day,metric,hits) VALUES(?,?,1)
    ON CONFLICT(day,metric) DO UPDATE SET hits=hits+1`);
  await db.batch(code.split(",").map(key => increment.bind(day, key)));
  return empty(204, cors);
}

async function authorized(request, digest) {
  const value = request.headers.get("Authorization");
  if (!digest || !value?.startsWith("Basic ") || value.length > 128) return false;
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  const actual = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
  return actual === digest;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol !== "https:" || url.search) return empty(404);
    try {
      if (request.method === "POST" && url.pathname === "/event") return await record(request, env.DB);
      if (request.method !== "GET" || url.pathname !== "/dashboard") return empty(404);
      if (!await authorized(request, env.DASHBOARD_HASH)) {
        return empty(401, { "WWW-Authenticate": 'Basic realm="AIP Mobile"' });
      }
      const { results } = await env.DB.prepare(
        "SELECT day,metric,hits FROM totals WHERE day >= ? ORDER BY day DESC"
      ).bind(indiaDay(-89)).all();
      return new Response(dashboard(results, indiaDay()), { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });
    } catch {
      return empty(503, cors);
    }
  },
  async scheduled(_, env) {
    await env.DB.prepare("DELETE FROM totals WHERE day < ?").bind(indiaDay(-89)).run();
  },
};
