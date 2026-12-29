import { places, opportunities, institutes, checked } from "../content/guide.mjs";
import { tracks } from "../content/mountain.mjs";
const now = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
let due = 0;
for (const record of [...places, ...institutes, ...opportunities, ...tracks]) {
  const age = (Date.parse(now) - Date.parse(record.checked || checked)) / 86400000;
  const interval = record.start ? 7 : record.courses ? 30 : 90;
  if (record.end < now || age >= interval || !Number.isFinite(age) || age < 0) {
    due++;
    console.log("Review or archive:", record.title || record.name);
  }
}
console.log(due, "listings due on", now);
if (due && process.env.GITHUB_ACTIONS) console.log("::warning::Seasonal content needs editorial review.");
