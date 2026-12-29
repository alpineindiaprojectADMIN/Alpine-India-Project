import { operations } from "./facilities.mjs";
import { forecast } from "./forecast.mjs";
import { conditions, dayChecks, questions, regions, tracks } from "../content/mountain.mjs";
import { sources } from "../content/guide.mjs";
import { escape, intro, link, mail, section } from "./layout.mjs";

function track({ id, title, source, videos, question, answer, extra }, index) {
  const lessons = videos.map(([code, name, duration]) => `<li>
    <a href="https://www.youtube.com/watch?v=${code}" target="_blank" rel="noopener noreferrer">
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path fill="currentColor" stroke="none" d="M10 7v10l7-5z"/></svg>
    <span>${escape(name)}</span><span>${duration}</span></a>
    <label><input type="checkbox" data-video="${code}" aria-label="Watched ${escape(name)}" /> Watched</label>
  </li>`).join("");
  return `<article id="${id}" class="track">
    <p class="eyebrow">0${index + 1} · ${videos.length} ${videos.length === 1 ? "video" : "videos"}</p>
    <h3>${escape(title)}</h3><p class="meta">${escape(source)}</p>
    <ol>${lessons}</ol>${extra ? link(...extra) : ""}
    <details><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>
  </article>`;
}

const review = questions.map(({ prompt, choices, answer, why }, i) => `<fieldset class="review-question">
  <legend>${i + 1}. ${escape(prompt)}</legend>
  ${choices.map((text, k) => `<label><input type="radio" name="question-${i}" value="${k}" /> ${escape(text)}</label>`).join("")}
  <p role="status" data-answer="${answer}"></p>
  <noscript><details><summary>Check answer</summary>${escape(choices[answer])}. ${escape(why)}</details></noscript>
  <p class="explanation" hidden>${escape(why)}</p>
</fieldset>`).join("");

const academy = intro(
  "AIP Academy · Free learning library",
  "Before your first run",
  "Choose skis or a board, then learn how to share the slopes and care for the mountains. Preview a lesson at home and bring your questions to an instructor on the snow.",
  link("#skiing", "Skiing", "btn") + link("#snowboarding", "Snowboarding", "btn") +
  link("#safety", "Slope safety") + link("#avalanche", "Avalanche awareness") +
  link("#stewardship", "Respect the mountains") + link("#review-lessons", "Quick quiz"),
) + section(
  "Your watchlist",
  `<p>These English videos open on YouTube in a new tab. Mark what you’ve watched here. This is independent study, with no certificate or assessment of your skills.</p>
  <div class="study-tools" hidden>
    <strong role="status" id="progress-text"></strong>
    <progress aria-label="Videos watched" max="${tracks.flatMap((t) => t.videos).length}" value="0"></progress>
    <label><input type="checkbox" id="remember" /> Save on this device</label>
    <button type="button" id="clear-videos" class="reset">Clear progress</button>
    <p id="save-note" role="status"></p>
  </div>
  <noscript><p>All lessons are available. Progress tracking requires JavaScript.</p></noscript>
  <div class="tracks">${tracks.map(track).join("")}</div>`,
  "watchlist",
) + section(
  "Check your understanding",
  `<p>Choose an answer to see the reasoning. You can try again. Your answers stay on this page.</p>${review}`,
  "review-lessons", "paper",
) + section(
  "From video to snow",
  `<p>International lessons cannot tell you if a slope in India is open or safe today. Online study cannot replace supervised practice or avalanche rescue training.</p>
  <div class="actions">${link("/learn.html", "First-day guide", "btn bright")}${link("/training.html", "Compare institutes")}${link("/conditions.html", "Weather and warnings")}</div>
  <p>${link(mail("AIP Academy video correction"), "Report a lesson issue")}</p>`,
  "practice", "dark",
);

const weather = intro(
  "Mountain day · India",
  "Weather and warnings",
  "Check snow reports for Gulmarg, Auli and Solang Valley. Look up facilities at all eight destinations and check official warnings before you leave.",
  link("#forecast", "Snow report", "btn") + link("#facilities", "Lifts and facilities") + link("#weather", "IMD warnings") + link("#bulletins", "Avalanche bulletins") + link("#checklist", "Day checklist"),
) + `<aside class="emergency" aria-label="Emergency help"><div class="page-width">
  <div><strong>Emergency in India?</strong> Contact local patrol or call 112. Coverage varies. AIP cannot send help or see your location.</div>
  <a class="btn bright" href="tel:112">Call&nbsp;112</a>
</div></aside>` + forecast + operations + section(
  "Official weather and snow reports",
  `<p>Use the India Meteorological Department (IMD) forecast for temperature, wind and expected precipitation. Check the station and elevation. Conditions on a ridge can differ from those in town.</p>
  <div class="actions">${link(conditions.forecast, "IMD forecasts", "btn")}${link(conditions.district, "All district warnings")}</div>
  <div class="region-links">${regions.map(([region, examples, code]) =>
    `<a href="https://mausam.imd.gov.in/imd_latest/contents/subdivisionwise-warning_mc.php?id=${code}"><strong>${escape(region)}</strong><span>${escape(examples)}</span><b>IMD warnings ↗</b></a>`,
  ).join("")}</div>
  <p><strong>Gulmarg snow depth.</strong> Look for the Gulmarg row and the observation date in the ${link(conditions.snow, "IMD Srinagar station report (PDF)")}. Snow depth is the amount on the ground. A blank reading does not mean zero snowfall.</p>`,
  "weather", "paper",
) + section(
  "Avalanche bulletins and alerts",
  `<p>Open the issuing authority’s bulletin. Match the district, altitude band and validity window to your trip. Read the issuer’s danger scale and instructions. An old bulletin or missing report gives no assurance of safety.</p>
  <div class="actions">${link(conditions.avalanche, "DRDO avalanche bulletins", "btn")}${link(sources.weather[1], "NDMA SACHET alerts")}</div>
  <p>If a source is unavailable, contact local authorities or patrol. Never infer slope safety from a weather forecast, a camera image or tracks. ${link("/learn.html#risk", "Understand managed terrain")}</p>`,
  "bulletins",
) + section(
  "Before you leave",
  `<p>Use this checklist for one trip. Print it or save a PDF before losing signal. Recheck conditions on the day.</p>
  <fieldset class="day-list"><legend>Day checklist</legend>${dayChecks.map((text) =>
    `<label><input type="checkbox" /> ${escape(text)}</label>`).join("")}</fieldset>
  <div class="trip-notes"><p>Destination and date</p><p>Meeting place and time</p><p>Local patrol contact</p><p>Last return transport</p></div>
  <div class="actions"><button type="button" class="btn" id="print-day" hidden>Print or save PDF</button>${link("/learn.html#packing", "Packing guide")}${link("/academy.html#avalanche", "Avalanche awareness")}${link("/respect-the-mountains.html#before", "Plan a low-waste trip")}</div>
  <p class="meta">${link(conditions.emergency, "India’s emergency response system")} · ${link(mail("Mountain information correction"), "Report a broken source")}</p>`,
  "checklist", "paper",
);

export const mountain = {
  academy: [
    "Free ski and snowboard videos for beginners",
    "Learn about boots, stopping and turning. Watch free videos on skiing, snowboarding and mountain safety, then try the AIP Academy quiz.",
    academy,
  ],
  conditions: [
    "Gulmarg, Auli and Solang Valley snow forecasts",
    "See snow depth estimates, recent snowfall and 24-hour forecasts for Gulmarg, Auli and Solang Valley. Find lift information and official weather warnings.",
    weather,
  ],
};
