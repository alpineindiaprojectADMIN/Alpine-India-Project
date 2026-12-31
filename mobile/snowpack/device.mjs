import { locate } from "./location.mjs";
import {
  calculateJwkThumbprint,
  decodeProtectedHeader,
  importJWK,
  jwtVerify,
} from "jose";
import { action, areas, digest, minute, random } from "./data.mjs";

export const appOrigin = "https://alpineindiaproject.com";
export const accountOrigin =
  "https://aip-snowpack.alpine-india-project.workers.dev";
export const pairing = "__Host-connect";
const headers = {
  "Access-Control-Allow-Origin": appOrigin,
  "Cache-Control": "private, no-store",
  "Content-Type": "application/json",
  "X-Content-Type-Options": "nosniff",
  Vary: "Origin",
};
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });
const failed = (status) => json({ error: true }, status);

// A fresh proof binds this device, endpoint and operation together. No browser
// session cookie or reusable bearer credential crosses the two origins.
async function verify(proof, path, now) {
  const { jwk } = decodeProtectedHeader(proof);
  if (jwk?.kty !== "EC" || jwk.crv !== "P-256" || jwk.d !== undefined)
    throw Error();
  const { payload } = await jwtVerify(proof, await importJWK(jwk, "ES256"), {
    algorithms: ["ES256"],
    typ: "aip-device+jwt",
    issuer: appOrigin,
    audience: accountOrigin + path,
    requiredClaims: ["iat", "exp", "jti"],
    maxTokenAge: "90s",
    currentDate: new Date(now),
    clockTolerance: 10,
  });
  if (typeof payload.jti !== "string" || !/^[a-f0-9-]{36}$/.test(payload.jti))
    throw Error();
  return { key: await calculateJwkThumbprint(jwk), payload };
}

export async function deviceRequest(req, db, form, now, cookie, response) {
  if (req.headers.get("Origin") !== appOrigin) return failed(403);
  const path = new URL(req.url).pathname;
  let proof;
  try {
    proof = await verify(form.get("proof"), path, now);
  } catch {
    return failed(403);
  }
  const { key, payload } = proof;
  const { op } = payload;
  const sql = (q, ...params) => db.prepare(q).bind(...params);
  const me = await sql(
    `SELECT r.id,r.nickname,r.home,r.sport,s.expires,s.digest AS session FROM devices d
     JOIN sessions s ON s.digest=d.session JOIN riders r ON r.id=s.rider
     WHERE d.device=? AND s.expires>?`,
    key,
    now,
  ).first();
  if (!me && path !== "/connect") return failed(401);
  const claimed = await sql(
    "INSERT OR IGNORE INTO used(nonce,expires) VALUES(?,?)",
    "device:" + key + ":" + payload.jti,
    now + 3 * minute,
  ).run();
  if (!claimed.meta.changes) return failed(409);
  if (path === "/connect" && op === "connect") {
    // SameSite=Lax cookies arrive on the subsequent top-level GET.
    return response("", 303, [cookie(pairing, key, 600)]);
  }
  if (!me) return failed(401);
  if (path === "/open" && op === "snowpack") {
    const secret = random();
    await sql(
      `INSERT INTO sessions(digest,rider,expires)
      SELECT ?,s.rider,s.expires FROM devices d JOIN sessions s ON s.digest=d.session
      WHERE d.device=? AND s.rider=? AND s.expires>?`,
      await digest(secret),
      key,
      me.id,
      now,
    ).run();
    return response("", 303, [
      cookie(pairing, "", 0),
      cookie("__Host-aip", secret, Math.floor((me.expires - now) / 1000)),
    ]);
  }
  if (path !== "/device") return failed(400);
  if (typeof op === "string" && op.startsWith("gps-") && me.nickname) {
    const result = await locate(db, me, payload, now);
    return result ? json(result) : failed(400);
  }
  if (op === "logout") {
    await action(db, me, new URLSearchParams({ action: "logout" }), now);
    return json({ signedOut: true });
  }
  if (op === "profile") {
    const { nickname, sport, home } = payload;
    if (![nickname, sport, home].every((v) => typeof v === "string"))
      return failed(400);
    if (
      !(await action(
        db,
        me,
        new URLSearchParams({ action: "profile", nickname, sport, home }),
        now,
      ))
    )
      return failed(400);
    Object.assign(me, { nickname: nickname.trim(), sport, home });
  } else if (op === "pin" || op === "unpin" || op === "import") {
    const ids = op === "import" ? payload.favourites : [payload.area];
    if (
      !Array.isArray(ids) ||
      ids.length > areas.size ||
      !ids.every((id) => areas.has(id))
    )
      return failed(400);
    if (ids.length)
      await db.batch(
        ids.map((area) =>
          sql(
            op === "unpin"
              ? "DELETE FROM favourites WHERE rider=? AND area=?"
              : "INSERT OR IGNORE INTO favourites(rider,area) VALUES(?,?)",
            me.id,
            area,
          ),
        ),
      );
  } else if (op !== "read") return failed(400);
  const pins = await sql(
    "SELECT area FROM favourites WHERE rider=? ORDER BY rowid",
    me.id,
  ).all();
  return json({
    expires: me.expires,
    rider: me.nickname
      ? { nickname: me.nickname, home: me.home, sport: me.sport }
      : null,
    favourites: pins.results.map((row) => row.area),
  });
}

export async function confirmDevice(db, key, raw, now) {
  if (!/^[\w-]{43}$/.test(key)) return false;
  const result = await db
    .prepare(
      `INSERT INTO devices(device,session)
    SELECT ?,digest FROM sessions WHERE digest=? AND expires>?
    ON CONFLICT(device) DO UPDATE SET session=excluded.session`,
    )
    .bind(key, await digest(raw), now)
    .run();
  return !!result.meta.changes;
}
