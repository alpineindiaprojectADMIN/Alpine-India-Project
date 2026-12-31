import { advisories, refreshAdvisories } from "./advisories.mjs";
import { groupView, groupAction } from "./groups.mjs";
import { deviceRequest, confirmDevice, appOrigin, pairing } from "./device.mjs";
import { emailAction } from "./email.mjs";
import { connectPage, goBack } from "./views.mjs";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  action,
  cleanup,
  contacts,
  day,
  digest,
  minute,
  random,
} from "./data.mjs";
import { dashboard, guest, page, signIn, appScript } from "./views.mjs";

const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const session = "__Host-aip";
const clear = () => [
  cookie(session, "", 0),
  cookie(attempt, "", 0),
  cookie(pairing, "", 0),
];
const attempt = "__Host-attempt";
const cookie = (name, value, seconds) =>
  name +
  "=" +
  value +
  "; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=" +
  seconds;
const getCookie = (request, key) =>
  request.headers
    .get("Cookie")
    ?.split(/;\s*/)
    .find((x) => x.startsWith(key + "="))
    ?.slice(key.length + 1);
const isToken = (value) =>
  typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const validClient = (id) =>
  typeof id === "string" && /^[\w-]+\.apps\.googleusercontent\.com$/.test(id);

function response(
  content,
  status = 200,
  cookies = [],
  login = false,
  script = false,
) {
  const google = login ? " https://accounts.google.com/gsi/" : "";
  const headers = new Headers({
    "Content-Type": script
      ? "application/javascript; charset=utf-8"
      : "text/html; charset=utf-8",
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy": `default-src 'none'; script-src 'self'${google}; connect-src 'self'${google}; style-src 'unsafe-inline'${google}; frame-src ${login ? google : "'none'"}; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
    "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  });
  for (const line of cookies) headers.append("Set-Cookie", line);
  if (status === 303) headers.set("Location", "/");
  return new Response(content, { status, headers });
}
const error = (status, message) =>
  response(
    page(`<p role="alert">${message}</p><a href="/">Back to Snowpack</a>`),
    status,
  );
const denied = () => error(403, "Please reopen Snowpack and try again.");
const offline = () =>
  error(
    503,
    "Snowpack sign-in is being set up. You can still use the guest app.",
  );

export async function googleSubject(token, client, nonce, keys = googleKeys) {
  const { payload } = await jwtVerify(token, keys, {
    issuer: ["accounts.google.com", "https://accounts.google.com"],
    audience: client,
    algorithms: ["RS256"],
    requiredClaims: ["iat", "exp", "sub", "nonce"],
    maxTokenAge: "5m",
  });
  if (
    !validClient(client) ||
    payload.nonce !== nonce ||
    typeof payload.sub !== "string" ||
    !payload.sub ||
    payload.sub.length > 255 ||
    (payload.azp !== undefined && payload.azp !== client)
  )
    throw Error("Invalid Google identity");
  return digest("aip-snowpack:google:" + payload.sub);
}

async function authenticate(req, env, form, now, keys) {
  const start = getCookie(req, attempt);
  if (!start || !/^\d{13}\.[a-f0-9]{64}$/.test(start)) return denied();
  const [time] = start.split(".");
  if (Number(time) > now || now - Number(time) > 5 * minute) return denied();
  const nonce = await digest(start);
  let subject;
  try {
    subject = await googleSubject(
      form.get("credential"),
      env.GOOGLE_CLIENT_ID,
      nonce,
      keys,
    );
  } catch {
    return denied();
  }
  const db = env.DB;
  // An attempt can grant one session. A replay cannot recreate a deleted account.
  const claimed = await db
    .prepare("DELETE FROM used WHERE nonce=? AND expires>?")
    .bind(nonce, now)
    .run();
  if (!claimed.meta.changes) return denied();
  const raw = random();
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO riders(subject) VALUES(?)").bind(subject),
    db
      .prepare(
        "INSERT INTO sessions(digest,rider,expires) SELECT ?,id,? FROM riders WHERE subject=?",
      )
      .bind(await digest(raw), now + 7 * day, subject),
  ]);
  return response("", 303, [
    cookie(session, raw, 604800),
    cookie(attempt, "", 0),
  ]);
}

export async function handle(req, env, now = Date.now(), keys = googleKeys) {
  const url = new URL(req.url);
  if (url.protocol !== "https:" || url.search) return denied();
  if (req.method === "GET" && url.pathname === "/account.js")
    return response(appScript, 200, [], false, true);
  if (req.method === "GET" && url.pathname === "/advisories" && env.DB) {
    return Response.json(await advisories(env.DB, now), {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": appOrigin,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  const devicePath = ["/connect", "/open", "/device"].includes(url.pathname);
  if (
    devicePath
      ? req.method !== "POST"
      : url.pathname !== "/" || !["GET", "POST"].includes(req.method)
  )
    return denied();
  const pilot = env.ACCESS === "pilot";
  if (
    !env.DB ||
    !validClient(env.GOOGLE_CLIENT_ID) ||
    (pilot ? !env.PILOT_CODE : env.ACCESS !== "open")
  )
    return offline();
  const raw = !devicePath && getCookie(req, session);
  const me =
    isToken(raw) &&
    (await env.DB.prepare(
      `SELECT r.id,r.nickname,r.sport,r.home,r.until_ms,s.expires
    FROM sessions s JOIN riders r ON r.id=s.rider WHERE s.digest=? AND s.expires>?`,
    )
      .bind(await digest(raw), now)
      .first());
  const csrf = me ? await digest("form:" + raw) : "";
  const device = getCookie(req, pairing);
  const mail = !!env.FIREBASE_KEY;
  if (req.method === "GET") {
    if (me && device) return response(page(connectPage(me, csrf)));
    const linked =
      me &&
      (await env.DB.prepare("SELECT 1 AS active FROM passwords WHERE rider=?")
        .bind(me.id)
        .first());
    return response(
      page(
        me
          ? dashboard(
              me,
              await contacts(env.DB, me.id, now),
              now,
              csrf,
              mail,
              !!linked,
              me.nickname ? await groupView(env.DB, me.id, now, csrf) : "",
            )
          : guest(pilot, mail),
      ),
    );
  }

  if (
    req.headers.get("Origin") !== (devicePath ? appOrigin : url.origin) ||
    !req.headers
      .get("Content-Type")
      ?.startsWith("application/x-www-form-urlencoded") ||
    !req.body ||
    Number(req.headers.get("Content-Length")) > 8192
  )
    return denied();
  const reader = req.body.getReader();
  const bytes = new Uint8Array(8192);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > bytes.length) {
      await reader.cancel();
      return denied();
    }
    bytes.set(value, length);
    length += value.length;
  }
  const form = new URLSearchParams(
    new TextDecoder().decode(bytes.subarray(0, length)),
  );
  if (devicePath)
    return deviceRequest(req, env.DB, form, now, cookie, response);
  const op = form.get("action");
  if (me && form.get("csrf") !== csrf) return denied();
  if (me && (op === "connect" || op === "skip")) {
    if (op === "connect") {
      if (!device || !(await confirmDevice(env.DB, device, raw, now)))
        return denied();
      return response(page(goBack), 200, [cookie(pairing, "", 0)]);
    }
    return response("", 303, [cookie(pairing, "", 0)]);
  }
  if (
    mail &&
    (["register", "reset", "resend"].includes(op) ||
      (me ? op === "link" : op === "login"))
  ) {
    if (
      !me &&
      (form.get("consent") !== "yes" ||
        (pilot && form.get("pilot") !== env.PILOT_CODE))
    )
      return denied();
    const result = await emailAction(env, form, me, now);
    if (result.linked) return response("", 303);
    if (!result.id)
      return response(
        page(
          '<section><p role="status">' +
            result.message +
            '</p><a href="/">Back to AIP account</a></section>',
        ),
      );
    const secret = random();
    await env.DB.prepare(
      "INSERT INTO sessions(digest,rider,expires) VALUES(?,?,?)",
    )
      .bind(await digest(secret), result.id, now + 7 * day)
      .run();
    return response("", 303, [
      cookie(session, secret, 604800),
      cookie(attempt, "", 0),
    ]);
  }
  if (op === "begin" && !me) {
    if (
      form.get("consent") !== "yes" ||
      (pilot && form.get("pilot") !== env.PILOT_CODE)
    )
      return denied();
    const attemptValue = now + "." + random();
    const nonce = await digest(attemptValue);
    // Only the server issues a challenge, after consent and the pilot gate.
    await env.DB.prepare("INSERT INTO used(nonce,expires) VALUES(?,?)")
      .bind(nonce, now + 5 * minute)
      .run();
    return response(
      page(signIn(env.GOOGLE_CLIENT_ID, nonce)),
      200,
      [cookie(attempt, attemptValue, 300)],
      true,
    );
  }
  if (op === "google" && !me) return authenticate(req, env, form, now, keys);
  if (!me || form.get("csrf") !== csrf) return denied();
  if (
    op === "delete" &&
    (await env.DB.prepare("SELECT 1 FROM passwords WHERE rider=?")
      .bind(me.id)
      .first())
  ) {
    if (!mail || !(await emailAction(env, form, me, now)).remove)
      return error(
        400,
        "Confirm the linked email and password to delete your account.",
      );
  }
  const outcome =
    me.nickname && /^(pack|trip)-/.test(op)
      ? await groupAction(env.DB, me.id, form, now)
      : await action(env.DB, me, form, now);
  if (!outcome)
    return error(
      400,
      "No change made. Check the details or refresh to see the current options.",
    );
  if (outcome === "signed-out") return response("", 303, clear());
  if (outcome.packCode)
    return response(
      page(
        `<section><h2>One-time pack code</h2><p>Share privately. Expires in 15 minutes. Approve the request in Members and requests.</p><code>${outcome.packCode}</code></section><a href="/">Done</a>`,
      ),
    );
  if (outcome.code)
    return response(
      page(`<section><h2>One-time invitation</h2>
    <p>Send this code privately to one friend. It expires in 15 minutes. Check who requests to join before approving.</p>
    <code>${outcome.code}</code></section><a href="/">Done</a>`),
    );
  return response("", 303);
}
export default {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch {
      return error(
        503,
        "Snowpack is unavailable. Refresh to confirm your changes.",
      );
    }
  },
  async scheduled(_event, env) {
    await cleanup(env.DB, Date.now());
    await refreshAdvisories(env.DB, Date.now());
  },
};
