// Public advisories are refreshed once by the scheduled Worker. Clients cannot
// trigger upstream downloads or pass coordinates to the authority.
import { parser } from "sax";
const base = "https://sachet.ndma.gov.in/cap_public_website/";
export const district = {
  gulmarg: "Baramulla",
  auli: "Chamoli",
  solang: "Kullu",
};
const match = /\b(Baramulla|Chamoli|Kullu)\b/i;
const maxAge = 20 * 60000;
export function candidates(feed) {
  const ids = new Set();
  // The portal sometimes transforms its RSS into a list of HTML anchors.
  const links = feed.matchAll(
    /<a\b[^>]*href=["']https:\/\/sachet\.ndma\.gov\.in\/cap_public_website\/FetchXMLFile\?identifier=(\d{12,22})["'][^>]*>([^<]+)<\/a>/gi,
  );
  for (const [, id, title] of links) if (match.test(title)) ids.add(id);
  for (const [item] of feed.matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)) {
    const id = item.match(
      /https:\/\/sachet\.ndma\.gov\.in\/cap_public_website\/FetchXMLFile\?identifier=(\d{12,22})\b/,
    )?.[1];
    if (id && match.test(item)) ids.add(id);
  }
  if (!ids.size && !feed.includes("FetchXMLFile?identifier="))
    throw Error("No feed");
  return [...ids].slice(0, 12);
}

export function readCap(xml, id) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || xml.length > 120000) throw Error();
  const reader = parser(true, { xmlns: true, strictEntities: true });
  const root = { children: [] },
    stack = [root];
  reader.onopentag = (tag) => {
    if (stack.length > 16 || tag.uri !== "urn:oasis:names:tc:emergency:cap:1.2")
      throw Error();
    const node = { name: tag.local, text: "", children: [] };
    stack.at(-1).children.push(node);
    stack.push(node);
  };
  reader.onclosetag = () => stack.pop();
  reader.ontext = reader.oncdata = (value) => {
    stack.at(-1).text += value;
  };
  reader.write(xml).close();
  const field = (node, key) => {
    const values = node.children.filter((c) => c.name === key);
    if (values.length > 1 || values[0]?.children.length) throw Error();
    return values[0]?.text.trim() || "";
  };
  const alert = root.children[0],
    top = (k) => field(alert, k);
  if (
    alert?.name !== "alert" ||
    root.children.length !== 1 ||
    top("scope") !== "Public" ||
    top("status") !== "Actual" ||
    !top("identifier").startsWith("IN-" + id + "_")
  )
    throw Error();
  const type = top("msgType");
  if (!["Cancel", "Update", "Alert"].includes(type)) throw Error();
  const references = top("references")
    .split(/\s+/)
    .map((s) => s.split(",")[1])
    .filter(Boolean);
  const identifier = top("identifier");
  if (type === "Cancel") return { identifier, references };
  const info = alert.children.find(
    (n) => n.name === "info" && /^en(-IN)?$/i.test(field(n, "language")),
  );
  if (!info) throw Error();
  const get = (k) => field(info, k);
  const headline = get("headline"),
    event = get("event"),
    sender = top("sender");
  const time = (value) =>
    /T.*(Z|[+-]\d\d:\d\d)$/.test(value) ? Date.parse(value) : NaN;
  const sent = time(top("sent")),
    from = time(get("effective") || top("sent")),
    expires = time(get("expires"));
  if (
    ![sent, from, expires].every(Number.isFinite) ||
    expires <= from ||
    !sender ||
    !headline ||
    !event ||
    headline.length > 1200 ||
    event.length > 80 ||
    sender.length > 120
  )
    throw Error();
  const areas = info.children
    .filter((c) => c.name === "area")
    .map((a) => field(a, "areaDesc"));
  if (!areas.length) throw Error();
  const resorts = Object.keys(district).filter((key) =>
    new RegExp("\\b" + district[key] + "\\b", "i").test(
      [headline, ...areas].join(" "),
    ),
  );
  return {
    identifier,
    references,
    notice: { id, event, headline, sender, sent, from, expires, resorts },
  };
}
async function load(url, etag, fetcher, limit) {
  const r = await fetcher(url, {
    headers: etag ? { "If-None-Match": etag } : {},
    // workerd only supports manual or follow at our compatibility date.
    // Reject redirects as non-200 responses without contacting the target.
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
  if (r.status === 304 && etag) return null;
  if (r.status !== 200 || !r.body) throw Error();
  const reader = r.body.getReader(),
    decoder = new TextDecoder();
  let text = "",
    length = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    length += chunk.value.length;
    if (length > limit) {
      await reader.cancel();
      throw Error();
    }
    text += decoder.decode(chunk.value, { stream: true });
  }
  return { body: text + decoder.decode(), etag: r.headers.get("etag") };
}
export async function refreshAdvisories(db, now, fetcher = fetch) {
  const sql = (q, ...args) => db.prepare(q).bind(...args);
  const put = (id, body, tag = null) =>
    sql(
      "INSERT OR REPLACE INTO advisory_cache VALUES(?,?,?,?)",
      id,
      now,
      tag,
      body,
    );
  const output = [],
    cache = [],
    removed = new Set();
  let partial = false;
  try {
    const feed = await load(base + "rss/rss_india.xml", null, fetcher, 1500000);
    const ids = candidates(feed.body);
    partial = ids.length === 12;
    for (const id of ids) {
      try {
        const previous = await sql(
          "SELECT body,etag FROM advisory_cache WHERE id=?",
          id,
        ).first();
        const fresh = await load(
          base + "FetchXMLFile?identifier=" + id,
          previous?.etag,
          fetcher,
          120000,
        );
        const result = readCap((fresh ?? previous).body, id);
        if (fresh) cache.push(put(id, fresh.body, fresh.etag));
        else
          cache.push(
            sql("UPDATE advisory_cache SET checked=? WHERE id=?", now, id),
          );
        result.references.forEach((ref) => removed.add(ref));
        if (result.notice) output.push(result);
      } catch {
        partial = true;
      }
    }
  } catch {
    partial = true;
  }
  const notices = output
    .filter((r) => !removed.has(r.identifier))
    .map((r) => r.notice);
  await db.batch([
    ...cache,
    put("current", JSON.stringify({ notices, partial })),
    sql("DELETE FROM advisory_cache WHERE checked<?", now - 3 * 86400000),
  ]);
}
export async function advisories(db, now) {
  const snapshot = await db
    .prepare("SELECT checked,body FROM advisory_cache WHERE id=?")
    .bind("current")
    .first();
  if (!snapshot || now < snapshot.checked || now - snapshot.checked >= maxAge)
    return { notices: [], partial: true, checked: null };
  const { notices, partial } = JSON.parse(snapshot.body);
  // A failed download is not a successful check with no current notices.
  if (partial && !notices.length)
    return { notices: [], partial: true, checked: null };
  return {
    checked: snapshot.checked,
    partial,
    notices: notices.filter(
      (n) => n.sent <= now && n.from <= now && n.expires > now,
    ),
  };
}
