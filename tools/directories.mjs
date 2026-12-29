import { checked, sources, places, institutes, opportunities } from "../content/guide.mjs";
import { escape, section, intro, rows, link, mail } from "./layout.mjs";
import { filters } from "./filters.mjs";
import { lessons } from "./lessons.mjs";

const date = (iso) =>
  new Date(iso + "T00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
const sourceLink = (key) => link(sources[key][1], sources[key][0]);
function evidence(item) {
  return `<div class="evidence"><p>${escape(item.status || "Source checked")} · ${date(item.checked || checked)}</p>
<p>${item.sources.map(sourceLink).join(" · ")}</p>
${link(mail("Correction for " + (item.name || item.title)), "Report incorrect information")}</div>`;
}
function facts(item, fields) {
  const unknown = Object.keys(fields)
    .filter((key) => !item[key])
    .map((key) => fields[key]);
  const known = Object.entries(fields).filter(([key]) => item[key]);
  return `<dl>${known.map(([key, label]) => `<div><dt>${label}</dt><dd>${escape(item[key])}</dd></div>`).join("")}${unknown.length ? `<div><dt>Unverified</dt><dd>${unknown.join(", ")}</dd></div>` : ""}</dl>`;
}
export const featured = rows(
  places
    .slice(0, 3)
    .map((p) => [
      link("/explore.html#" + p.id, p.name),
      `<strong>${p.state} · ${p.type}</strong><p>${p.summary}</p>`,
    ]),
);
const features = {
  Skiing: "ski",
  Snowboarding: "board",
  "Beginner options": "beginner",
  "Lift access": "lifts",
  Courses: "courses",
  "Equipment rental": "rental",
};
const detail = {
  altitude: "Altitude",
  season: "Typical season",
  lifts: "Lifts",
  operations: "Current operations",
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  board: "Snowboarding",
  courses: "Training",
  rental: "Rentals",
  cost: "Indicative fees",
  stay: "Accommodation",
  airport: "Airport",
  rail: "Rail connection",
  road: "Road",
  permits: "Permits",
  safety: "Safety",
  emergency: "Emergency",
  environment: "Environment",
};
const defaults = {
  ski: true,
  season: "Winter only as a guide. Check dates.",
  safety: "Check local advisories and patrol boundaries. Stay within open managed areas.",
  emergency: "112 is India’s general emergency line. Check local patrol contacts on arrival.",
  environment: "Respect closures, pack out waste and check local rules.",
};
const directory = filters(
  "destinations",
  { Region: places.map((p) => p.state), Type: places.map((p) => p.type) },
  places.map((place) => {
    const p = { ...defaults, ...place };
    const tags = Object.keys(features).filter((key) => p[features[key]]);
    return {
      fields: { Region: p.state, Type: p.type, tags },
      html: `<article id="${p.id}"><p class="eyebrow">${escape(p.state)} · ${escape(p.region)}</p><h3>${escape(p.name)}</h3>
<p class="meta">${escape(p.type)} · ${escape(p.status || "Operations unverified")}</p><p>${escape(p.summary)}</p>
<details><summary>Travel, facilities and sources</summary>${facts(p, detail)}
<p>${sourceLink("emergency")} · ${link("/learn.html#risk", "Terrain and risk")}</p>${evidence(p)}</details></article>`,
    };
  }),
  Object.keys(features),
);
const explore =
  intro(
    "Explore",
    "Skiing and snowboarding in India",
    "Compare destinations, training locations and early proposals. A listing doesn’t mean a lift is running or a slope is open.",
  ) +
  section(
    "Find a place",
    `<p>Filters show documented options, including past programmes. Confirm snow, transport, permits, costs and lessons directly before booking.</p><div class="actions">${link("/conditions.html", "Weather and warnings", "btn")}${link("/learn.html#risk", "Read about mountain risks")}</div>` +
      directory,
  );
const training =
  intro(
    "Learn and train",
    "Training institutes",
    "Compare programmes before applying. Fees, eligibility and dates change. AIP has no affiliation with the institutes listed.",
  ) +
  section(
    "Where to apply",
    filters(
      "institutes",
      {},
      institutes.map((i) => ({
        fields: {},
        html: `<article><p class="eyebrow">${escape(i.short)} · ${escape(i.location)}</p><h3>${escape(i.name)}</h3>
 ${facts(i, { courses: "Courses", eligibility: "Entry", duration: "Length", fees: "Indicative fees", registration: "Registration" })}${evidence(i)}</article>`,
      })),
    ),
  ) +
  section(
    "Choosing a course",
    link("/learn.html#levels", "Understand the levels") +
      " · " +
      link("/opportunities.html", "Browse dates"),
    "",
    "dark",
  );

export function calendar(compact = false) {
  if (!opportunities.length) return "<p>No verified dates yet. Check the institute calendar.</p>";
  const cards = opportunities.map((o) => ({
    fields: { Discipline: o.discipline, Type: o.kind },
    html: `<article data-start="${o.start}" data-end="${o.end}" data-deadline="${o.deadline || ""}">
<p class="eyebrow"><span class="timing">Published dates</span> · ${escape(o.organiser)} · ${escape(o.kind)}</p>
<h3>${escape(o.title)}</h3><p>${date(o.start)} – ${date(o.end)}</p>
${compact ? "" : facts({ ...o, deadline: o.deadline ? date(o.deadline) : null }, { location: "Location", discipline: "Discipline", eligibility: "Eligibility", deadline: "Apply by", fees: "Fees" }) + sourceLink(o.registration) + evidence(o)}
</article>`,
  }));
  const body = compact
    ? `<div class="teasers">${cards.map((c) => c.html).join("")}</div><p class="empty" hidden>No upcoming sessions verified. Check the institute calendar.</p>`
    : filters(
        "opportunities",
        {
          Discipline: opportunities.map((o) => o.discipline),
          Type: opportunities.map((o) => o.kind),
          Status: ["Upcoming", "In progress", "Deadline passed", "Expired"],
        },
        cards,
      );
  return `<p>Published dates only. Confirm places and deadlines with the organiser. ${sourceLink("schedule")}</p>${body}`;
}
const events =
  intro(
    "Opportunities",
    "Winter sports calendar",
    "Find published course dates. We’ll add skiing and snowboarding competitions in India when we can check notices with organisers.",
  ) +
  section("Official notices", calendar()) +
  section(
    "For athletes",
    `<p id="athletes">Before you travel, check the discipline, age group, qualification results required, entry deadline, cancellation rules and who can enter you. Ask your coach or organiser for the original notice. Share identity documents only through their verified process.</p>
<p>We welcome public calls for camps, qualifications, scholarships, athlete development, sponsorship, volunteer roles and international events. Please send the official notice without private profiles.</p>
${link(mail("Official opportunity notice"), "Suggest a listing", "btn bright")}`,
    "",
    "dark",
  );
export const directories = {
  explore: [
    "Ski destinations in India",
    "Compare Gulmarg skiing, Auli skiing, training at Solang and seasonal ski areas with official sources and access notes.",
    explore,
  ],
  learn: [
    "Learn skiing and snowboarding in India",
    "Plan a first lesson, compare equipment and course levels, and understand mountain risks in India.",
    lessons +
      evidence({
        name: "Beginner guide",
        sources: [
          "helmet",
          "conduct",
          "boundaries",
          "education",
          "emergency",
          "weather",
          "schedule",
          "teaching",
        ],
      }).replace('class="evidence"', 'class="evidence page-width"'),
  ],
  training: [
    "Ski and snowboard training institutes",
    "Find ski training and snowboarding courses in India. Compare eligibility, published fees and application links.",
    training,
  ],
  opportunities: [
    "Winter sports opportunities in India",
    "Browse published ski and snowboard course dates and check how to verify competition entries.",
    events,
  ],
};
