import { day, digest, minute } from "./data.mjs";

// Passwords pass through this handler once. Never log form data, provider
// responses or URLs. D1 only sees a digest of Firebase's stable user ID.
async function firebase(env, method, body) {
  const result = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:" +
      method +
      "?key=" +
      encodeURIComponent(env.FIREBASE_KEY),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // Never forward credentials. Treat 3xx as a failed sign-in below.
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!result.ok) throw Error("Authentication unavailable");
  return result.json();
}
export const mailFields = (link = false) => `
  <label>Email<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
  <label>Password<input name="password" type="password" autocomplete="current-password" maxlength="256"></label>
  <button name="action" value="${link ? "link" : "login"}">${link ? "Link verified email" : "Sign in with email"}</button>
  <button class="soft" name="action" value="register">Create email login</button>
  <button class="soft" name="action" value="reset">Reset password</button>
  <button class="soft" name="action" value="resend">Resend verification</button>`;

export const instructions = `<p>Use at least 12 characters for a new password. AIP forwards your email and password to Firebase without saving either in the AIP database. Firebase stores the email, manages your password and sends verification and reset links. Verify your email before signing in. For a reset, enter only your email.</p>`;
const generic =
  "If eligible, check your inbox for a link from Firebase. After verification, return to link your email if you use Google, or sign in with email.";
const failed =
  "Could not sign in. Check your email, password and verification, or try a reset.";
export async function emailAction(env, form, me, now, send = firebase) {
  const db = env.DB,
    op = form.get("action");
  const email = form.get("email")?.trim(),
    password = form.get("password");
  if (
    op === "link" &&
    (!me ||
      !Number.isFinite(me.expires) ||
      me.expires <= now ||
      me.expires - 7 * day < now - 10 * minute)
  ) {
    return {
      message:
        "For your protection, sign out and sign in with Google again before linking an email.",
    };
  }
  if (
    !env.FIREBASE_KEY ||
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  )
    return { message: failed };
  if (op !== "reset" && (!password || password.length > 256))
    return { message: "Enter your email and password." };
  if (op === "register" && Array.from(password).length < 12)
    return { message: "Choose a password of at least 12 characters." };
  if (["register", "reset", "resend"].includes(op)) {
    const slot = Math.floor(now / (2 * minute));
    const once = await db
      .prepare("INSERT OR IGNORE INTO used(nonce,expires) VALUES(?,?)")
      .bind(
        await digest("mail:" + op + ":" + slot + ":" + email.toLowerCase()),
        now + 2 * minute,
      )
      .run();
    if (!once.meta.changes) return { message: generic };
  }
  let idToken, record;
  try {
    if (op === "reset") {
      await send(env, "sendOobCode", { email, requestType: "PASSWORD_RESET" });
      return { message: generic };
    }
    ({ idToken } = await send(
      env,
      op === "register" ? "signUp" : "signInWithPassword",
      { email, password, returnSecureToken: true },
    ));
    if (!idToken) throw Error();
    if (op === "register" || op === "resend") {
      await send(env, "sendOobCode", { idToken, requestType: "VERIFY_EMAIL" });
      return { message: generic };
    }
    const lookup = await send(env, "lookup", { idToken });
    record = lookup.users?.[0];
  } catch {
    return {
      message: ["register", "reset", "resend"].includes(op) ? generic : failed,
    };
  }
  if (
    !record?.localId ||
    record.disabled ||
    record.emailVerified !== true ||
    record.email?.toLowerCase() !== email.toLowerCase()
  )
    return { message: failed };
  const identity = await digest("aip:firebase:" + record.localId);
  const changed = String(record.passwordUpdatedAt ?? record.validSince ?? "");
  const sql = (query, ...args) => db.prepare(query).bind(...args);
  const existing = await sql(
    "SELECT rider,changed FROM passwords WHERE identity=?",
    identity,
  ).first();
  if (op === "delete") {
    if (!me || existing?.rider !== me.id || form.get("confirm") !== "delete")
      return { message: failed };
    await send(env, "delete", { idToken });
    return { remove: true };
  }
  if (op === "link" && me) {
    const bound = await sql(
      "INSERT OR IGNORE INTO passwords(identity,rider,changed) VALUES(?,?,?)",
      identity,
      me.id,
      changed,
    ).run();
    return bound.meta.changes
      ? { linked: true }
      : {
          message:
            "This login is already in use. Accounts cannot be merged here.",
        };
  }
  if (op !== "login" || me) return { message: failed };
  if (existing) {
    if (existing.changed !== changed) {
      // Invalidate old sessions (including paired devices) on the first
      // verified sign-in after a provider-side password change.
      await db.batch([
        sql("DELETE FROM sessions WHERE rider=?", existing.rider),
        sql("DELETE FROM signals WHERE rider=?", existing.rider),
        sql(
          "UPDATE passwords SET changed=? WHERE identity=?",
          changed,
          identity,
        ),
      ]);
    }
    return { id: existing.rider };
  }
  // Explicit linking in an authenticated Google account is the only way
  // to associate two login methods. Never trust a matching email alone.
  const subject = "email:" + identity;
  await db.batch([
    sql("INSERT OR IGNORE INTO riders(subject) VALUES(?)", subject),
    sql(
      "INSERT INTO passwords(identity,rider,changed) SELECT ?,id,? FROM riders WHERE subject=?",
      identity,
      changed,
      subject,
    ),
  ]);
  return {
    id: (
      await sql(
        "SELECT rider FROM passwords WHERE identity=?",
        identity,
      ).first()
    ).rider,
  };
}
