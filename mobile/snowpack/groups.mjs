import { areas, day, digest, minute, random } from "./data.mjs";

const clean = (s, max) =>
  s && s.length <= max && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,_-]*$/u.test(s);
const active = "SELECT pack FROM members WHERE rider=? AND pending IS NULL";
const count =
  "SELECT count(*) FROM members WHERE pack=packs.id AND pending IS NULL";
export async function groupAction(db, id, form, now) {
  const get = (k) => form.get(k)?.trim();
  const op = get("action"),
    p = Number(get("pack")),
    target = Number(get("target"));
  const sql = (q, ...args) => db.prepare(q).bind(...args);
  const change = async (q, ...args) =>
    (await sql(q, ...args).run()).meta.changes > 0;
  if (op === "pack-new") {
    const name = get("name");
    return (
      !!clean(name, 36) &&
      change(
        "INSERT OR IGNORE INTO packs(owner,name,public) SELECT ?,?,? WHERE (SELECT count(*) FROM packs WHERE owner=?)<5",
        id,
        name,
        Number(get("public") === "yes"),
        id,
      )
    );
  }
  if (op === "pack-request" || op === "pack-code" || op === "pack-enter") {
    const code = get("code")?.toLowerCase();
    const byCode = op === "pack-code";
    if (byCode ? !/^[a-f0-9]{24}$/.test(code) : !Number.isSafeInteger(p))
      return false;
    const hash = byCode ? await digest(code) : "";
    const query = sql(
      `INSERT OR IGNORE INTO members(pack,rider,pending)
   SELECT id,?,? FROM packs WHERE ${byCode ? "invite=? AND deadline>?" : "id=? AND public=1"}
   ${op === "pack-enter" ? "AND id IN (SELECT pack FROM open_entry)" : ""}
   AND owner<>? AND (${count})<20 AND (SELECT count(*) FROM members WHERE rider=?)<15
   AND (SELECT count(*) FROM members WHERE pack=packs.id)<40
   AND NOT EXISTS(SELECT 1 FROM links WHERE state='blocked' AND ((sender=owner AND recipient=?) OR (recipient=owner AND sender=?)))`,
      id,
      op === "pack-enter" ? null : now + day,
      ...(byCode ? [hash, now] : [p]),
      id,
      id,
      id,
      id,
    );
    const [res] = await db.batch(
      byCode
        ? [
            query,
            sql(
              "UPDATE packs SET invite=NULL,deadline=NULL WHERE invite=? AND changes()>0",
              hash,
            ),
          ]
        : [query],
    );
    return res.meta.changes > 0;
  }
  if (!Number.isSafeInteger(p) || p <= 0) return false;
  const owned = " WHERE id=? AND owner=?";
  if (op === "pack-invite") {
    const code = random(12);
    return (await change(
      "UPDATE packs SET invite=?,deadline=?" + owned,
      await digest(code),
      now + 15 * minute,
      p,
      id,
    ))
      ? { packCode: code }
      : false;
  }
  if (op === "pack-open")
    return change(
      `INSERT OR IGNORE INTO open_entry(pack) SELECT id FROM packs WHERE id=? AND owner=? AND public=1 AND (${count})=1`,
      p,
      id,
    );
  if (op === "pack-review")
    return change(
      "DELETE FROM open_entry WHERE pack=? AND EXISTS(SELECT 1 FROM packs" +
        owned +
        ")",
      p,
      p,
      id,
    );
  if (op === "pack-visibility") {
    const next = Number(get("public") === "yes");
    const [result] = await db.batch([
      sql(
        "UPDATE packs SET public=?,invite=NULL,deadline=NULL" + owned,
        next,
        p,
        id,
      ),
      sql(
        "DELETE FROM open_entry WHERE pack=? AND EXISTS(SELECT 1 FROM packs" +
          owned +
          ")",
        p,
        p,
        id,
      ),
      sql(
        "DELETE FROM members WHERE pack=? AND pending IS NOT NULL AND EXISTS(SELECT 1 FROM packs" +
          owned +
          ")",
        p,
        p,
        id,
      ),
    ]);
    return result.meta.changes > 0;
  }
  if (op === "pack-delete")
    return (
      get("confirm") === "yes" && change("DELETE FROM packs" + owned, p, id)
    );
  if (op === "pack-leave")
    return change(
      "DELETE FROM members WHERE pack=? AND rider=? AND NOT EXISTS(SELECT 1 FROM packs" +
        owned +
        ")",
      p,
      id,
      p,
      id,
    );
  if (op === "trip-new") {
    const meeting = get("meeting"),
      time = get("time"),
      capacity = Number(get("capacity"));
    if (
      !clean(meeting, 60) ||
      !areas.has(get("area")) ||
      !Number.isInteger(capacity) ||
      capacity < 2 ||
      capacity > 20 ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time)
    )
      return false;
    const starts = Date.parse(time + ":00+05:30");
    if (
      !Number.isFinite(starts) ||
      starts <= now ||
      starts > now + 90 * day ||
      local(starts) !== time
    )
      return false;
    return change(
      `INSERT INTO trips(pack,host,area,meeting,starts,capacity)
   SELECT ?,?,?,?,?,? WHERE ? IN (${active}) AND (SELECT count(*) FROM trips WHERE pack=? AND starts>?)<10`,
      p,
      id,
      get("area"),
      meeting,
      starts,
      capacity,
      p,
      id,
      p,
      now - day,
    );
  }
  if (!Number.isSafeInteger(target) || target <= 0) return false;
  if (op === "pack-approve")
    return change(
      `UPDATE members SET pending=NULL WHERE pack=? AND id=? AND pending>? AND
 EXISTS(SELECT 1 FROM packs WHERE id=? AND owner=? AND (${count})<20 AND NOT EXISTS(SELECT 1 FROM links WHERE state='blocked' AND ((sender=owner AND recipient=members.rider) OR (recipient=owner AND sender=members.rider))))`,
      p,
      target,
      now,
      p,
      id,
    );
  if (op === "pack-remove")
    return change(
      "DELETE FROM members WHERE pack=? AND id=? AND rider<>? AND EXISTS(SELECT 1 FROM packs" +
        owned +
        ")",
      p,
      target,
      id,
      p,
      id,
    );
  if (op === "trip-cancel")
    return change(
      "DELETE FROM trips WHERE pack=? AND id=? AND (host=? OR EXISTS(SELECT 1 FROM packs" +
        owned +
        "))",
      p,
      target,
      id,
      p,
      id,
    );
  if (op === "trip-leave")
    return change(
      "DELETE FROM riders_joined WHERE pack=? AND trip=? AND rider=?",
      p,
      target,
      id,
    );
  if (op === "trip-join")
    return change(
      `INSERT OR IGNORE INTO riders_joined(pack,trip,rider)
 SELECT pack,id,? FROM trips WHERE pack=? AND id=? AND starts>? AND host<>? AND pack IN (${active})
 AND NOT EXISTS(SELECT 1 FROM links WHERE state='blocked' AND ((sender=host AND recipient=?) OR (recipient=host AND sender=?)))
 AND (SELECT count(*) FROM riders_joined WHERE trip=trips.id)<capacity-1`,
      id,
      p,
      target,
      now,
      id,
      id,
      id,
      id,
    );
  return false;
}
const local = (t) => new Date(t + 330 * minute).toISOString().slice(0, 16);
export async function groupView(db, id, now, csrf) {
  const rows = async (q, ...args) =>
    (
      await db
        .prepare(q)
        .bind(...args)
        .all()
    ).results;
  const packs = await rows(
    `SELECT p.id,p.name,p.public,p.owner,p.id IN (SELECT pack FROM open_entry) AS direct,m.rider,m.pending FROM packs p LEFT JOIN members m ON m.pack=p.id AND m.rider=?
 WHERE m.pending>? OR (m.pending IS NULL AND (m.rider=? OR (p.public=1 AND NOT EXISTS (SELECT 1 FROM links WHERE state='blocked' AND ((sender=p.owner AND recipient=?) OR (recipient=p.owner AND sender=?))))))
 ORDER BY m.rider IS NULL,p.id DESC LIMIT 60`,
    id,
    now,
    id,
    id,
    id,
  );
  // One membership query is the authority for all private detail below.
  const members = await rows(
    `SELECT m.*,r.nickname FROM members m JOIN riders r ON r.id=m.rider JOIN packs p ON p.id=m.pack
 WHERE m.pack IN (${active}) AND (m.pending IS NULL OR (m.pending>? AND p.owner=?))
 AND NOT EXISTS(SELECT 1 FROM links WHERE state='blocked' AND ((sender=m.rider AND recipient=?) OR (recipient=m.rider AND sender=?)))`,
    id,
    now,
    id,
    id,
    id,
  );
  const trips = await rows(
    `SELECT t.*,j.rider FROM trips t LEFT JOIN riders_joined j ON j.trip=t.id WHERE t.pack IN (${active}) AND starts>? ORDER BY starts`,
    id,
    now - day,
  );
  const form = (
    op,
    label,
    pack = 0,
    target = 0,
    fields = "",
    style = "soft",
  ) => `<form method="post" action="/">
 <input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="pack" value="${pack}"><input type="hidden" name="target" value="${target}">
 ${fields}<button class="${style}" name="action" value="${op}">${label}</button></form>`;
  // Names and meeting points are restricted at write time. Escape again at render.
  const esc = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const card = (p) => {
    const admin = p.owner === id,
      people = members.filter((m) => m.pack === p.id);
    const nick = (rid) =>
      esc(people.find((m) => m.rider === rid)?.nickname ?? "Member");
    const events = trips.filter((t) => t.pack === p.id);
    const rides = events
      .filter(
        (t, i) =>
          events.findIndex((x) => x.id === t.id) === i &&
          people.some((m) => m.rider === t.host),
      )
      .map((t) => {
        const joined = events
          .filter((j) => j.id === t.id && j.rider)
          .map((j) => j.rider);
        const remaining = t.capacity - joined.length - 1;
        return `<article><h3>${areas.get(t.area)} · ${local(t.starts).replace("T", " ")} IST</h3>
  <p>Meet at ${esc(t.meeting)} · Hosted by ${nick(t.host)}</p>
  <p>${[t.host, ...joined].map(nick).join(", ")} · ${t.starts <= now ? "Started" : remaining + " spaces left"}</p>
  ${id === t.host ? "" : joined.includes(id) ? form("trip-leave", "Leave trip", p.id, t.id) : remaining && t.starts > now ? form("trip-join", "Join trip", p.id, t.id) : ""}
  ${admin || id === t.host ? form("trip-cancel", "Cancel trip", p.id, t.id, "", "stop") : ""}</article>`;
      })
      .join("");
    return `<details><summary>${esc(p.name)} · ${p.public ? "Public" : "Private"}${admin ? " · Admin" : ""}</summary>
 ${p.direct ? "<p>Open entry · Any pilot rider can join and see pack details.</p>" : ""}
 <h3>Ride together</h3>${rides || "<p>No trips scheduled.</p>"}
 <details><summary>Plan a trip</summary><p>Members can see your nickname and plans. Choose a public meeting place. No private addresses, contact details or route instructions.</p>
 ${form(
   "trip-new",
   "Create trip",
   p.id,
   0,
   `<label>Resort<select name="area">${Array.from(areas, ([k, v]) => '<option value="' + k + '">' + v + "</option>").join("")}</select></label>
 <label>Meet in the next 90 days · IST<input type="datetime-local" name="time" required></label>
 <label>Public meeting point<input name="meeting" autocomplete="off" maxlength="60" required></label>
 <label>Total riders including host<input type="number" min="2" max="20" value="4" name="capacity" required></label>`,
   "",
 )}</details>
 <details><summary>Members and requests</summary>${people
   .map(
     (
       m,
     ) => `<article>${esc(m.nickname)}${m.rider === p.owner ? " · Admin" : ""}${m.pending ? form("pack-approve", "Approve", p.id, m.id) : ""}
 ${admin && id !== m.rider ? form("pack-remove", m.pending ? "Decline" : "Remove member", p.id, m.id, "", "stop") : ""}</article>`,
   )
   .join("")}</details>
 ${
   admin
     ? `<details><summary>Manage pack</summary>${form("pack-invite", "Create pack code", p.id)}
 ${p.public ? (p.direct ? form("pack-review", "Require approval", p.id) : people.filter((m) => !m.pending).length === 1 ? form("pack-open", "Allow direct joining", p.id, 0, "<p>Any pilot rider could join and see your trips. Available only before other members join.</p>") : "") : ""}
 <p>Changing visibility clears invitations and pending requests. Existing members stay. Approval is required again.</p>
 ${form("pack-visibility", p.public ? "Make private" : "Make public", p.id, 0, p.public ? "" : '<input type="hidden" name="public" value="yes">')}
 ${form("pack-delete", "Delete pack", p.id, 0, '<label><input required type="checkbox" name="confirm" value="yes"> Delete all trips and memberships</label>', "stop")}</details>`
     : form("pack-leave", "Leave pack", p.id, 0, "", "stop")
 }</details>`;
  };
  return `<section><h2>Packs &amp; trips</h2><p>Only members see trips and each other’s nicknames. Public pack names appear in the pilot. Joining never shares GPS. Use Map in AIP to choose who can see you.</p>
 ${packs
   .filter((p) => p.rider && !p.pending)
   .map(card)
   .join("")}
 <details><summary>Start a pack</summary>${form("pack-new", "Create pack", 0, 0, '<label>Pack name<input required maxlength="36" name="name" placeholder="Use a group nickname"></label><label><input type="checkbox" name="public" value="yes"> Public in the pilot · Approval required by default</label>', "")}</details>
 <details><summary>Find or join a pack</summary>
 ${form("pack-code", "Use pack code", 0, 0, '<label>Private pack code<input name="code" required maxlength="24" autocomplete="off"></label>')}
 <label>Search packs<input id="pack-filter" type="search" autocomplete="off"></label>
 <p>Joining shows members your nickname. Requests share your nickname with the admin and expire in 24 hours. Leaving removes your trips and reservations.</p>
 ${packs
   .filter((p) => !p.rider || p.pending)
   .map(
     (p) =>
       `<article data-discovery><strong>${esc(p.name)}</strong>${p.pending ? form("pack-leave", "Withdraw request", p.id) : p.direct ? form("pack-enter", "Join public pack", p.id) : form("pack-request", "Request membership", p.id)}</article>`,
   )
   .join("")}
 </details></section>`;
}
