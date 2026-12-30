import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyListings } from "../tools/evidence.mjs";
import { places, institutes, opportunities, sources, iismGuide } from "../content/guide.mjs";
import { tracks } from "../content/mountain.mjs";

const sample = structuredClone({ places, institutes, opportunities, sources, tracks, iismGuide });
const today = "2026-12-29";
for (const item of [...sample.places, ...sample.institutes, ...sample.opportunities, ...sample.tracks, sample.iismGuide])
  item.checked = today;
verifyListings(sample, today);

function reject(change, pattern) {
  const input = structuredClone(sample);
  change(input);
  assert.throws(() => verifyListings(input, today), pattern);
}
reject(({ iismGuide }) => { iismGuide.checked = "2026-11-29"; }, /current source/);
reject(({ iismGuide }) => { iismGuide.sources = ["schedule"]; }, /Missing IISM/);
reject(({ sources }) => { sources.water[1] = sources.district[1]; }, /Unexpected publisher/);
reject(({ places }) => { delete places[0].ski; }, /explicit/);
reject(({ places }) => { places[0].sources = ["schedule"]; }, /destination evidence/);
reject(({ places }) => { places[0].operations = "Open"; }, /restricted/);
reject(({ institutes }) => { institutes[0].identity = "schedule"; }, /government identity/);
reject(({ institutes }) => { institutes[0].name = "Unrelated ski school"; }, /government identity/);
reject(({ institutes }) => { institutes[0].sources = ["manali"]; }, /Provider programme/);
reject(({ institutes }) => { institutes[0].courses = "Certified instructors"; }, /status claim/);
reject(({ institutes }) => { institutes[0].guideCertificate = "123"; }, /restricted/);
reject(({ institutes }) => { institutes[0].checked = "2026-02-30"; }, /Invalid date/);
reject(({ institutes }) => { institutes[0].checked = "2026-12-30"; }, /current source/);
reject(({ institutes }) => { delete institutes[0].checked; }, /review date/);
reject(({ opportunities }) => { opportunities[0].checked = "2026-12-22"; }, /current source/);
reject(({ opportunities }) => { opportunities[0].registration = "manali"; }, /application/);
reject(({ opportunities }) => { opportunities.find((o) => o.location === "Kargil").fees = "100"; }, /disagree/);
reject(({ sources }) => { sources.schedule[1] = "https://iismgulmarg.in.example.org"; }, /Unexpected publisher/);
reject(({ sources }) => { sources.ministry[1] = sources.district[1]; }, /Unexpected publisher/);
reject(({ sources }) => { sources.jim[1] = "http://www.jawaharinstitutepahalgam.com"; }, /HTTPS/);
reject(({ tracks }) => { tracks[0].checked = "2025-01-01"; }, /Academy track/);
assert.doesNotMatch(readFileSync("about.html", "utf8"), /DSLV|Level 1 snowboard instructor/i);
console.log("Evidence, review dates, disputed fees and credential checks passed.");
