import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { parse } from "parse5";
import { places, opportunities, institutes, sources, iismGuide } from "../content/guide.mjs";
import { tracks } from "../content/mountain.mjs";
import { verifyListings } from "./evidence.mjs";

const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
const count = verifyListings({ places, institutes, opportunities, sources, tracks, iismGuide }, today);
const reviews = JSON.parse(readFileSync("content/page-reviews.json", "utf8"));
const pages = readdirSync(".").filter((file) => file.endsWith(".html"));
const failures = [];

// Detect changed copy and link targets independently of layout-only edits.
// An exact match identifies the reviewed version. It cannot prove a claim is true.
function* copy(node) {
  if (node.nodeName === "#text" && node.value.trim()) yield node.value.trim().replace(/\s+/g, " ");
  for (const { name, value } of node.attrs ?? []) {
    if (["href", "src", "alt", "aria-label", "content", "data-cf-beacon", "data-fields", "data-lat", "data-lon", "data-notice", "data-start", "data-end", "data-deadline"].includes(name))
      yield [name, value];
  }
  for (const child of node.childNodes ?? []) yield* copy(child);
}

for (const file of pages) {
  const html = readFileSync(file, "utf8");
  const words = [...copy(parse(html))];
  const digest = createHash("sha256").update(JSON.stringify(words)).digest("hex");
  const review = reviews[file];
  if (review?.digest !== digest || !review?.basis?.trim() || !review?.checked ||
      !Number.isFinite(Date.parse(review.checked)) || new Date(review.checked).toISOString().slice(0, 10) !== review.checked ||
      review.checked > today) {
    failures.push(file + " needs source review. Candidate digest " + digest);
  }
}
for (const file of Object.keys(reviews)) {
  if (!pages.includes(file)) failures.push("Remove obsolete review for " + file);
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(count, "listings,", tracks.length, "Academy tracks and", pages.length, "page reviews checked on", today);
}
