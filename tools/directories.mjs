import { forecastPoints } from "../content/forecast.mjs";
import { sources, places, institutes, opportunities, gulmargFees } from "../content/guide.mjs";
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
export function evidence(item) {
  return `<div class="evidence"><p>Sources reviewed · ${date(item.checked)}</p>
${item.identity ? `<p>Institute identity · ${sourceLink(item.identity)}</p>` : ""}
<p>${item.identity ? "Published programme · " : ""}${item.sources.map(sourceLink).join(" · ")}</p>
${link(mail("Correction for " + (item.name || item.title)), "Report incorrect information")} · ${link("/training.html#standards", "How we check listings")}</div>`;
}
function facts(item, fields) {
  const known = Object.entries(fields).filter(([key]) => item[key]);
  return known.length ? `<dl>${known.map(([key, label]) => `<div><dt>${label}</dt><dd>${escape(item[key])}</dd></div>`).join("")}</dl>` : "";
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
};
const directory = filters(
  "destinations",
  { Region: places.map((p) => p.state), Type: places.map((p) => p.type) },
  places.map((p) => {
    const tags = Object.keys(features).filter((key) => p[features[key]]);
    return {
      fields: { Region: p.state, Type: p.type, tags },
      html: `<article id="${p.id}"><p class="eyebrow">${escape(p.state)} · ${escape(p.region)}</p><h3>${escape(p.name)}</h3>
<p class="meta">${escape(p.type)} · Sources reviewed ${date(p.checked)}</p><p>${escape(p.summary)}</p>${forecastPoints[p.id] ? link("/conditions.html?place=" + p.id + "#forecast", p.name + " forecast") : ""}
${p.id === "gulmarg" ? `<p>${link("/iism-course.html", "IISM ski course alumni guide")}</p>` : ""}
<p>${link("/conditions.html#facilities-" + p.id, p.name + " facilities and status")}</p>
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
    "Compare places described in district records and course notices. A listing doesn’t mean a lift is running or a slope is open.",
  ) +
  section(
    "Find a place",
    `<p>Filters reflect published sources. Confirm current transport, access, fees and lessons directly before booking.</p><div class="actions">${link("/conditions.html", "Weather and warnings", "btn")}${link("/learn.html#risk", "Read about mountain risks")}${link("/respect-the-mountains.html#before", "Visiting responsibly")}</div>` +
      directory,
  );
const training =
  intro(
    "Learn and train",
    "Training institutes",
    "Compare published programmes. We check the institute’s identity and course sources. Accreditation, individual qualifications and current availability require separate checks.",
    link("/iism-course.html", "Inside the Gulmarg course", "btn") + link("#standards", "How we check listings") + link("#credentials", "Check a guide’s credentials"),
  ) +
  section(
    "Published programmes",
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
    "Inside the Gulmarg course",
    `<p>${escape(gulmargFees)} IISM says the course fee includes your bed, meals, training and ski equipment.</p>
<p>Check the application steps and packing list, then see how past students spent a day in training.</p>
${link("/iism-course.html", "Read the alumni guide", "btn")}`,
    "gulmarg-course",
    "paper",
  ) +
  section(
    "How we check listings",
    rows([
      ["Institute identity", "We cross-check the name and location against a government source and link to the institute’s own materials. AIP has no affiliation with the listed institutes."],
      ["Course details", "Dates and fees belong to the cited programme. We omit disputed amounts. Check your batch, final price and cancellation terms directly with the organiser before paying."],
      ["Guides and instructors", "AIP does not list individual guides or certify instructors. Ask for the exact award, issuing body, discipline and validity dates. Confirm current status and the scope of practice directly with the issuer. Check any local permissions separately.", "credentials"],
      ["Corrections", `Use the correction link on the listing. Include the public source and date, and keep personal records and certificate images private. ${link(mail("Training listing review"), "Request a review")}`],
    ]),
    "standards",
  ) +
  section(
    "Choosing a course",
    `<p>Ask the organiser about refill points, waste collection and local access rules. ${link("/respect-the-mountains.html", "Plan a low-waste trip")}</p>` +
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
    html: `<article data-start="${o.start}" data-end="${o.end}" data-checked="${o.checked}" data-deadline="${o.deadline || ""}">
<p class="eyebrow"><span class="timing">Published dates</span> · ${escape(o.organiser)} · ${escape(o.kind)}</p>
<h3>${escape(o.title)}</h3><p>${date(o.start)} – ${date(o.end)}</p>
${compact ? `<p class="meta">Notice reviewed ${date(o.checked)}</p>` : facts({ ...o, deadline: o.deadline ? date(o.deadline) : null }, { location: "Location", discipline: "Discipline", eligibility: "Eligibility", deadline: "Apply by", fees: "Fees" }) + (o.organiser === "IISM" && o.location === "Gulmarg" && o.discipline === "Skiing" ? `<p>${link("/iism-course.html", "Read the alumni guide")}</p>` : "") + sourceLink(o.registration) + evidence(o)}
</article>`,
  }));
  const body = compact
    ? `<div class="teasers">${cards.map((c) => c.html).join("")}</div><p class="empty" hidden>No upcoming sessions verified. Check the institute calendar.</p>`
    : filters(
        "opportunities",
        {
          Discipline: opportunities.map((o) => o.discipline),
          Type: opportunities.map((o) => o.kind),
          Status: ["Upcoming", "Within scheduled dates", "Deadline passed", "Expired", "Recheck notice"],
        },
        cards,
      );
  return `<p>These are scheduled dates. Confirm the course is running and places are available with the organiser. ${sourceLink("schedule")}</p>${body}`;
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
    "Where to ski and snowboard in India",
    "Compare Gulmarg, Auli, Solang Valley and other Indian ski areas. Check access, equipment hire and beginner options against published sources.",
    explore,
  ],
  learn: [
    "Learn skiing and snowboarding in India",
    "Skis or a snowboard? Find out what to rent, what to pack and what to ask an instructor before your first lesson in India.",
    lessons +
      evidence({
        name: "Beginner guide",
        checked: "2026-12-29",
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
    "Ski and snowboard courses in India",
    "Compare training institutes in India by course length, entry requirements and published fees. Follow the institutes’ own links to check how to apply.",
    training,
  ],
  opportunities: [
    "IISM ski and snowboard course dates",
    "Find skiing dates for Gulmarg and Kargil and snowboarding dates for Gulmarg. Check eligibility and confirm availability directly with IISM.",
    events,
  ],
};
