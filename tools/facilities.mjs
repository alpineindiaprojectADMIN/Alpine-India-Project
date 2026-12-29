import { facilities } from "../content/facilities.mjs";
import { places } from "../content/guide.mjs";
import { escape, link, section, mail } from "./layout.mjs";

// Display a reviewed bulletin only inside its stated, same-day IST window.
// Static HTML always falls back to unconfirmed, including without JavaScript.
export function facilityRow({ name, source, notice }) {
  const identity = new URL(source[1]);
  if (identity.protocol !== "https:" || !name.trim() || !source[0].trim())
    throw new Error("Missing facility evidence");
  let attributes = "";
  let citation = "";
  if (notice) {
    const { status, issued, expires, url } = notice;
    const validTime = (s) => /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d\+05:30$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(Date.parse(s) + 19800000).toISOString().slice(0, 16) === s.slice(0, 16);
    if (!["Open", "Closed", "On hold", "Limited"].includes(status) ||
        !validTime(issued) || !validTime(expires) || issued.slice(0, 10) !== expires.slice(0, 10) ||
        issued >= expires || new URL(url).origin !== identity.origin)
      throw new Error("Invalid facility notice for " + name);
    attributes = ` data-notice="${escape(JSON.stringify({ status, issued, expires }))}"`;
    citation = `<span class="facility-notice" hidden>${link(url, "Operating notice")} · ${issued.slice(0, 10)} · ${issued.slice(11, 16)}–${expires.slice(11, 16)} IST</span>`;
  }
  return `<li${attributes}><div><strong>${escape(name)}</strong>${link(source[1], source[0])}${citation}</div><span class="facility-state">Unconfirmed</span></li>`;
}

export const operations = section(
  "Lifts and facilities",
  `<p>Check each lift and service separately. “Unconfirmed” means AIP has no current operating notice. Contact the operator before travelling. An open lift doesn’t confirm which runs are open.</p>
  <div class="facility-list">${places.map(({ id, name }) => {
    const items = facilities[id];
    if (!items?.length) throw new Error("Missing facility sources for " + name);
    return `<details id="facilities-${id}">
      <summary>${escape(name)} <span class="facility-count">Status unconfirmed</span></summary>
      <ul>${items.map(facilityRow).join("\n")}</ul>
${id === "gulmarg" ? link("https://jammukashmircablecar.com/notifications.html", "Check cable car notices") : ""}
    </details>`;
  }).join("\n")}</div>
  <p class="meta">Facility sources reviewed 29 December 2026. Opening times can change. ${link(mail("Facility report for AIP"), "Share a dated operator notice")}</p>`,
  "facilities", "paper",
);
