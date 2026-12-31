import { cutoff, minute, random } from "./data.mjs";

const bounds = {
  gulmarg: [74.367, 34.035, 0.0802164, 0.066475],
  auli: [79.562, 30.539, 0.0667514, 0.0574919],
  solang: [77.151, 32.314, 0.0435799, 0.0368307],
};
function valid({ area, lon, lat, accuracy, measured }, now) {
  if (
    typeof area !== "string" ||
    !Object.hasOwn(bounds, area) ||
    ![lon, lat, accuracy, measured].every(Number.isFinite)
  )
    return false;
  const [x, y, w, h] = bounds[area];
  return (
    Math.abs(lon - x) * 2 <= w &&
    Math.abs(lat - y) * 2 <= h &&
    accuracy > 0 &&
    accuracy <= 200 &&
    Number.isSafeInteger(measured) &&
    measured <= now + 5000 &&
    measured > now - 30000
  );
}
const eligible = `SELECT l.id friendship,NULL mine,NULL theirs, 'Friend' label,CASE WHEN sender=?1 THEN recipient ELSE sender END peer
 FROM links l WHERE state='friends' AND (sender=?1 OR recipient=?1)
 UNION ALL
 SELECT NULL,a.id,b.id,p.name,b.rider FROM members a JOIN members b ON a.pack=b.pack JOIN packs p ON p.id=a.pack
 WHERE a.rider=?1 AND b.rider<>?1 AND a.pending IS NULL AND b.pending IS NULL
 AND NOT EXISTS(SELECT 1 FROM links WHERE state='blocked' AND ((sender=?1 AND recipient=b.rider) OR (sender=b.rider AND recipient=?1)))`;
export async function locate(db, me, payload, now) {
  const { id, session } = me;
  const { op, area, lat, lon, accuracy, measured, ticket } = payload;
  const sql = (q, ...args) => db.prepare(q).bind(...args);
  if (op === "gps-stop") {
    await sql("DELETE FROM fixes WHERE rider=?", id).run();
    return { stopped: true };
  }
  if (op === "gps-list") {
    const { results: choices } = await sql(
      `SELECT a.*,r.nickname,EXISTS(SELECT 1 FROM viewers v WHERE v.rider=?1 AND v.peer=a.peer AND v.friendship IS a.friendship AND v.mine IS a.mine AND v.theirs IS a.theirs) AS granted FROM (${eligible}) a JOIN riders r ON r.id=a.peer ORDER BY label,r.nickname`,
      id,
    ).all();
    const { results: pins } = await sql(
      `SELECT r.nickname,f.area,f.lon,f.lat,f.measured,f.accuracy,f.once_only,
    CASE WHEN f.once_only=1 THEN f.until_ms ELSE min(f.until_ms,f.updated+120000) END expires
    FROM viewers v JOIN fixes f ON f.rider=v.rider JOIN riders r ON r.id=v.rider
    WHERE v.peer=? AND f.until_ms>? AND (f.once_only=1 OR f.updated>?)`,
      id,
      now,
      now - 2 * minute,
    ).all();
    const mine = await sql(
      "SELECT area,until_ms,once_only FROM fixes WHERE rider=? AND until_ms>? AND (once_only=1 OR updated>?)",
      id,
      now,
      now - 2 * minute,
    ).first();
    return {
      choices: choices.map((a) => ({
        granted: !!a.granted,
        key: a.friendship ? "f" + a.friendship : "m" + a.mine + "-" + a.theirs,
        label: a.nickname + " · " + a.label + " · #" + a.peer,
      })),
      pins,
      mine: mine ?? null,
      now,
    };
  }
  if (!valid(payload, now)) return false;
  const fix = [lat, lon, Math.ceil(accuracy), measured, now];
  if (op === "gps-update") {
    if (typeof ticket !== "string") return false;
    const changed = await sql(
      `UPDATE fixes SET lat=?,lon=?,accuracy=?,measured=?,updated=?
   WHERE rider=? AND session=? AND ticket=? AND area=? AND once_only=0 AND until_ms>? AND updated>? AND updated<=?
   AND EXISTS(SELECT 1 FROM viewers WHERE rider=?)`,
      ...fix,
      id,
      session,
      ticket,
      area,
      now,
      now - 2 * minute,
      now - 55 * 1000,
      id,
    ).run();
    return changed.meta.changes ? { updated: true } : false;
  }
  const { targets, duration, consent } = payload;
  if (
    op !== "gps-start" ||
    consent !== true ||
    !Array.isArray(targets) ||
    !targets.length ||
    targets.length > 19 ||
    !["once", "15", "60", "day"].includes(duration)
  )
    return false;
  const until = Math.min(
    me.expires,
    duration === "day"
      ? (cutoff(now) ?? 0)
      : now + (duration === "60" ? 60 : 15) * minute,
  );
  if (until <= now) return false;
  const { results } = await sql(eligible, id).all();
  const selected = targets.map((t) =>
    results.find(
      (a) =>
        t ===
        (a.friendship ? "f" + a.friendship : "m" + a.mine + "-" + a.theirs),
    ),
  );
  if (
    selected.some((a) => !a) ||
    new Set(selected.map((a) => a.peer)).size !== targets.length
  )
    return false;
  const token = random(16);
  const [created] = await db.batch([
    sql(
      `INSERT INTO fixes(rider,session,ticket,area,until_ms,once_only,lat,lon,accuracy,measured,updated)
 SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM fixes WHERE until_ms>? AND (once_only=1 OR updated>?))<20
 AND NOT EXISTS(SELECT 1 FROM fixes WHERE rider=? AND until_ms>? AND (once_only=1 OR updated>?))
 ON CONFLICT(rider) DO UPDATE SET session=excluded.session,ticket=excluded.ticket,area=excluded.area,until_ms=excluded.until_ms,once_only=excluded.once_only,lat=excluded.lat,lon=excluded.lon,accuracy=excluded.accuracy,measured=excluded.measured,updated=excluded.updated`,
      id,
      session,
      token,
      area,
      until,
      Number(duration === "once"),
      ...fix,
      now,
      now - 2 * minute,
      id,
      now,
      now - 2 * minute,
    ),
    sql(
      "DELETE FROM viewers WHERE rider=? AND EXISTS(SELECT 1 FROM fixes WHERE ticket=? AND rider=?)",
      id,
      token,
      id,
    ),
    ...selected.map((a) =>
      sql(
        `INSERT INTO viewers(rider,peer,friendship,mine,theirs)
 SELECT ?1,peer,friendship,mine,theirs FROM (${eligible}) WHERE peer=?2 AND friendship IS ?3 AND mine IS ?4 AND theirs IS ?5
 AND EXISTS(SELECT 1 FROM fixes WHERE rider=?1 AND ticket=?6)`,
        id,
        a.peer,
        a.friendship,
        a.mine,
        a.theirs,
        token,
      ),
    ),
  ]);
  return created.meta.changes ? { ticket: token, until } : false;
}
