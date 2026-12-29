import { commitments, tripStages, winterSources } from "../content/stewardship.mjs";
import { escape, link, section } from "./layout.mjs";
import { cleanupPath } from "./community.mjs";

const hero = `<div class="band dark ridge-banner"><div class="page-width">
<p class="eyebrow">AIP Academy · Mountain care</p>
<h1>Respect the mountains</h1>
<p class="lead">From the village bus stop to the last lift, small choices matter. Learn how to keep snow days clean and give wildlife and local communities space.</p>
<div class="actions">${link("#pledge", "Take the Mountain Pledge", "btn bright")}${link("/academy.html#stewardship", "Watch the lessons")}</div>
</div></div>`;

const guide = section(
  "A cleaner day on snow",
  `<div class="trip-stages">${tripStages.map(({ title, tips }, index) =>
    `<div><p class="eyebrow">0${index + 1}</p><h3>${escape(title)}</h3>
    ${tips.map((tip) => `<p>${escape(tip)}</p>`).join("\n")}</div>`,
  ).join("\n")}</div>
  <div class="actions">${link("/conditions.html#checklist", "Print the day checklist", "btn")}${link(winterSources.winter, "Leave No Trace winter guidance")}</div>`,
  "before", "paper",
);

const snow = section(
  "Beyond the ski slope",
  `<p>Across the Hindu Kush Himalaya, snow cover helps regulate surface temperatures. As the snow melts, it feeds rivers that supply farms and cities downstream. ${link(winterSources.snow, "Read ICIMOD’s research on snow")}</p>
  <p>Local rules vary. For example, ${link(winterSources.ladakh, "Ladakh Tourism’s visitor advisory")} asks travellers to avoid littering. Check the current guidance for the place you’re visiting.</p>
  <p class="meta">Sources checked 29 December 2026 · ${link("/academy.html#stewardship", "Waste and wildlife lessons")}</p>`,
);

const pledge = section(
  "The Mountain Pledge",
  `<p>Make a personal commitment for your next trip. This is optional. AIP doesn’t save your choices or collect your name.</p>
  <fieldset class="day-list"><legend>Five things I’ll do</legend>
    ${commitments.map((line) => `<label><input type="checkbox" /> ${escape(line)}</label>`).join("\n")}
  </fieldset>
  <div id="pledge-controls" hidden>
    <p role="status" id="pledge-status"></p>
    <div class="actions">
      <button type="button" class="btn" id="take-pledge" disabled>Take the pledge</button>
      <button type="button" class="reset" id="reset-pledge">Start over</button>
    </div>
  </div>`,
  "pledge", "paper",
);

const community = section(
  "Help plan a local cleanup",
  `<p>This is a proposal. Start by asking residents where a cleanup would help and who can collect the waste. Share a suggestion with AIP before organising a visit.</p>
  <div class="actions">${link(cleanupPath, "View the proposal", "btn bright")}${link("/community.html#join", "Contact the community")}</div>`,
  "get-involved", "dark",
);

export const stewardship = {
  "respect-the-mountains": [
    "Respect the mountains",
    "Plan a low-waste snow day, protect plants and wildlife, respect mountain communities and take AIP’s optional Mountain Pledge.",
    hero + guide + snow + pledge + community,
  ],
};
