import {
  entryTable,
  groupTables,
  groupCleanup,
  locationTables,
  locationCleanup,
  advisoryTable,
} from "./schema.mjs";
// The only record of a check-in is the current, directed share for one accepted connection.
export const schema = [
  `CREATE TABLE IF NOT EXISTS riders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT UNIQUE NOT NULL,
    nickname TEXT, sport TEXT, home TEXT, invite TEXT UNIQUE, until_ms INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    digest TEXT PRIMARY KEY, rider INTEGER NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
    expires INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS devices (
    device TEXT PRIMARY KEY, session TEXT NOT NULL REFERENCES sessions(digest) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS favourites (
    rider INTEGER NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
    area TEXT NOT NULL CHECK(area IN ('gulmarg','auli','solang')), PRIMARY KEY(rider,area)
  )`,
  `CREATE TABLE IF NOT EXISTS passwords (
    identity TEXT PRIMARY KEY, rider INTEGER UNIQUE NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
    changed TEXT NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS session_owner ON sessions(rider)",
  "CREATE TABLE IF NOT EXISTS used (nonce TEXT PRIMARY KEY, expires INTEGER NOT NULL)",
  `CREATE TABLE IF NOT EXISTS links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender INTEGER NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
    recipient INTEGER NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
    state TEXT NOT NULL CHECK(state IN ('request','friends','blocked')),
    until_ms INTEGER, CHECK(sender <> recipient)
  )`,
  "CREATE UNIQUE INDEX IF NOT EXISTS pair ON links(min(sender,recipient),max(sender,recipient))",
  "CREATE INDEX IF NOT EXISTS sent ON links(sender)",
  "CREATE INDEX IF NOT EXISTS received ON links(recipient)",
  `CREATE TABLE IF NOT EXISTS signals (
    link INTEGER NOT NULL REFERENCES links(id) ON DELETE CASCADE,
    rider INTEGER NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
    area TEXT CHECK(area IN ('gulmarg','auli','solang')), expires INTEGER,
    wave INTEGER, PRIMARY KEY(link,rider)
  )`,
  ...groupTables,
  entryTable,
  ...locationTables,
  advisoryTable,
];
export const minute = 60000;
export const day = 1440 * minute;
export const areas = new Map([
  ["gulmarg", "Gulmarg"],
  ["auli", "Auli"],
  ["solang", "Solang Valley"],
]);
export const sports = ["Ski", "Snowboard", "Both"];
export function cutoff(now) {
  // 18:00 IST = 12:30 UTC. Do not roll evening check-ins over to tomorrow.
  const end = Math.floor((now + 330 * minute) / day) * day + 750 * minute;
  return now < end ? end : null;
}
export function random(size = 32) {
  return Array.from(crypto.getRandomValues(new Uint8Array(size)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
export async function digest(text) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
export function cleanup(db, now) {
  return db.batch(
    [
      ...groupCleanup,
      ...locationCleanup,
      "DELETE FROM sessions WHERE expires<=?",
      "DELETE FROM used WHERE expires<=?",
      "UPDATE riders SET invite=NULL, until_ms=NULL WHERE until_ms<=?",
      "DELETE FROM links WHERE state='request' AND until_ms<=?",
      "UPDATE signals SET area=NULL, expires=NULL WHERE expires<=?",
      "UPDATE signals SET wave=NULL WHERE wave<=?",
    ].map((sql) => db.prepare(sql).bind(now)),
  );
}

export async function contacts(db, id, now) {
  const { results } = await db
    .prepare(
      `SELECT l.id, l.state, l.sender=? AS outgoing, r.nickname,
    CASE WHEN mine.expires>? THEN mine.area END AS sharing,
    CASE WHEN other.expires>? THEN other.area END AS visiting,
    CASE WHEN other.wave>? THEN other.wave END AS waved,
    CASE WHEN mine.wave>? THEN mine.wave END AS sent
    FROM links l JOIN riders r ON r.id=CASE WHEN l.sender=? THEN l.recipient ELSE l.sender END
    LEFT JOIN signals mine ON mine.link=l.id AND mine.rider=?
    LEFT JOIN signals other ON other.link=l.id AND other.rider=r.id
    WHERE (l.sender=? OR l.recipient=?) AND (l.state='friends'
      OR (l.state='request' AND l.until_ms>?) OR (l.state='blocked' AND l.sender=?))
    ORDER BY l.id DESC`,
    )
    .bind(id, now, now, now, now, id, id, id, id, now, id)
    .all();
  return results;
}

export async function action(db, me, form, now) {
  const id = me.id;
  const op = form.get("action");
  const sql = (query, ...args) => db.prepare(query).bind(...args);
  const change = async (statement) => (await statement.run()).meta.changes > 0;
  if (op === "delete" && form.get("confirm") === "delete") {
    await sql("DELETE FROM riders WHERE id=?", id).run();
    return "signed-out";
  }
  if (op === "logout") {
    await db.batch([
      sql("DELETE FROM sessions WHERE rider=?", id),
      sql("DELETE FROM signals WHERE rider=?", id),
      sql("UPDATE packs SET invite=NULL,deadline=NULL WHERE owner=?", id),
      sql("UPDATE riders SET invite=NULL,until_ms=NULL WHERE id=?", id),
    ]);
    return "signed-out";
  }
  if (op === "hide") {
    await sql("DELETE FROM fixes WHERE rider=?", id).run();
    await sql(
      "UPDATE signals SET area=NULL,expires=NULL WHERE rider=?",
      id,
    ).run();
    return true;
  }
  if (op === "profile") {
    const name = form.get("nickname")?.trim();
    const sport = form.get("sport"),
      home = form.get("home");
    if (
      !name ||
      name.length > 24 ||
      !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(name) ||
      !sports.includes(sport) ||
      !areas.has(home)
    )
      return false;
    return change(
      sql(
        "UPDATE riders SET nickname=?, sport=?, home=? WHERE id=?",
        name,
        sport,
        home,
        id,
      ),
    );
  }
  if (!me.nickname) return false;
  if (op === "invite") {
    const code = random(12);
    if (
      !(await change(
        sql(
          "UPDATE riders SET invite=?,until_ms=? WHERE id=?",
          await digest(code),
          now + 15 * minute,
          id,
        ),
      ))
    )
      return false;
    return { code };
  }
  if (op === "cancel")
    return change(
      sql("UPDATE riders SET invite=NULL,until_ms=NULL WHERE id=?", id),
    );
  if (op === "join") {
    const code = form.get("code")?.trim().toLowerCase();
    if (!code || !/^[a-f0-9]{24}$/.test(code)) return false;
    const hash = await digest(code);
    // Requester must possess a short-lived code. The issuer must still approve the request.
    const [request] = await db.batch([
      sql(
        `INSERT OR IGNORE INTO links(sender,recipient,state,until_ms)
        SELECT ?,id,'request',? FROM riders WHERE invite=? AND until_ms>? AND id<>?
        AND (SELECT count(*) FROM links WHERE sender=? OR recipient=?)<50
        AND (SELECT count(*) FROM links WHERE sender=riders.id OR recipient=riders.id)<50`,
        id,
        now + day,
        hash,
        now,
        id,
        id,
        id,
      ),
      sql(
        "UPDATE riders SET invite=NULL,until_ms=NULL WHERE invite=? AND id<>?",
        hash,
        id,
      ),
    ]);
    return request.meta.changes > 0;
  }
  const link = Number(form.get("link"));
  if (!Number.isSafeInteger(link) || link < 1) return false;
  if (op === "accept")
    return change(
      sql(
        `UPDATE links SET state='friends',until_ms=NULL
    WHERE id=? AND recipient=? AND state='request' AND until_ms>?`,
        link,
        id,
        now,
      ),
    );
  if (op === "remove")
    return change(
      sql(
        `DELETE FROM links WHERE id=? AND
    (sender=? OR (recipient=? AND state<>'blocked'))`,
        link,
        id,
        id,
      ),
    );
  if (op === "block") {
    const [result] = await db.batch([
      sql(
        `UPDATE links SET state='blocked',until_ms=NULL,
        recipient=CASE WHEN sender=? THEN recipient ELSE sender END, sender=?
        WHERE id=? AND (sender=? OR recipient=?) AND state<>'blocked'`,
        id,
        id,
        link,
        id,
        id,
      ),
      sql(
        "DELETE FROM signals WHERE link=? AND EXISTS(SELECT 1 FROM links WHERE id=? AND sender=? AND state='blocked')",
        link,
        link,
        id,
      ),
    ]);
    return result.meta.changes > 0;
  }
  if (op === "stop")
    return change(
      sql(
        "UPDATE signals SET area=NULL,expires=NULL WHERE link=? AND rider=?",
        link,
        id,
      ),
    );
  const allowed =
    "FROM links WHERE id=? AND state='friends' AND (sender=? OR recipient=?)";
  if (op === "wave") {
    return change(
      sql(
        `INSERT INTO signals(link,rider,wave) SELECT id,?,? ${allowed}
      ON CONFLICT(link,rider) DO UPDATE SET wave=excluded.wave WHERE wave IS NULL OR wave<=?`,
        id,
        now + 30 * minute,
        link,
        id,
        id,
        now,
      ),
    );
  }
  const area = form.get("area");
  const end = cutoff(now);
  if (
    op === "share" &&
    areas.has(area) &&
    end &&
    form.get("consent") === "yes"
  ) {
    return change(
      sql(
        `INSERT INTO signals(link,rider,area,expires) SELECT id,?,?,? ${allowed}
      ON CONFLICT(link,rider) DO UPDATE SET area=excluded.area,expires=excluded.expires`,
        id,
        area,
        end,
        link,
        id,
        id,
      ),
    );
  }
  return false;
}
