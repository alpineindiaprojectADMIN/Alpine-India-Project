import { sources, gulmargFeeBands, iismGuide } from "../content/guide.mjs";
import { evidence } from "./directories.mjs";
import { link, section } from "./layout.mjs";

const source = (key) => link(sources[key][1], sources[key][0]);
const label = (text) => `<p class="eyebrow">${text}</p>`;
const official = label("Official information");
const alumni = label("Alumni experience");
const planning = label("Planning estimates");

// A word joiner keeps price ranges on one line.
const part = (title, body, id, style = "") =>
  section(title, `<div class="guide-body">${body.replace(/(₹[\d,]+)–(?=\d)/g, "$1\u2060–\u2060")}</div>`, id, style);
const list = (items, tag = "ul", style = "") =>
  `<${tag} class="${style}">${items.map((item) => `<li>${item}</li>`).join("\n")}</${tag}>`;
const checklist = (title, items) =>
  `<fieldset class="day-list"><legend>${title}</legend>${items.map((item) => `<label class="item"><input type="checkbox" /> <span>${item}</span></label>`).join("\n")}</fieldset>`;

const hero = `<div class="band dark guide-hero"><div class="page-width">
<p class="eyebrow">Gulmarg · Jammu and Kashmir</p>
<h1>Inside the IISM ski course</h1>
<p class="lead">Thinking of spending 14 days at the Indian Institute of Skiing and Mountaineering (IISM)? Check the costs and entry rules, then see what past students remember about training in Gulmarg.</p>
<nav class="jump" aria-label="On this page"><a href="#summary">Fees</a> <a href="#booking">How to apply</a> <a href="#costs">Trip budget</a> <a href="#travel">Travel</a> <a href="#day">A training day</a> <a href="#skills">Skills</a> <a href="#living">Campus life</a> <a href="#packing">Packing list</a></nav>
</div>
<figure><img src="/assets/images/iism-campus.jpg" width="1600" height="1400" alt="The IISM building in Gulmarg, with green roofs, seen across a field of snow" /><figcaption>Photo: Sai Kumar</figcaption></figure></div>`;

const summary = part(
  "Course fees",
  `${official}
<p>For 2026–27, IISM lists these fees for skiing and snowboarding in Gulmarg. The published age range is 10–40. Instructor courses have separate terms.</p>
<div class="fees">${gulmargFeeBands.map(({ age, amount }) => `<p><strong>${amount}</strong> ${age}</p>`).join("")}</div>
<p>The fee covers accommodation, meals, training and ski equipment. Ask which items are issued for your batch before buying or hiring gear.</p>
<p>Check the ${source("schedule")} and ${source("admission")}. If your application shows a different amount, ask IISM to confirm the fee in writing before you pay.</p>
<p class="meta">AIP is independent of IISM. A scheduled course does not confirm a place is available.</p>`,
  "summary",
);

const booking = part(
  "How to apply",
  `${official}
<p>Start with the ${source("register")}. Check that you can attend the full course. IISM allows you to attend one course per year.</p>
${list([
    "<strong>Choose a level.</strong> Intermediate applicants need an A or B in Basic. Advanced applicants need an A in Intermediate. For either level, upload the previous course certificate from a nationally recognised institute.",
    "<strong>Prepare your files.</strong> Have your photo, signature, education certificate or marksheet, and birth certificate ready. IISM specifies JPEG, JPG or PNG images, each no larger than 500 KB. Check with IISM if the form gives different instructions.",
    "<strong>Submit through IISM.</strong> Use a mobile number you can access. IISM says eligible applicants receive a payment link by email after submitting the form. Check the message against your application before paying.",
    "<strong>Check the terms.</strong> IISM’s pages differ on refunds if a course is cancelled. Ask for written confirmation. If snow is insufficient, IISM may substitute other activities.",
    "<strong>Prepare for reporting.</strong> Bring your latest medical fitness certificate from a general physician. IISM requires a signed indemnity form before joining.",
  ], "ol", "steps")}
<div class="alumni-note">${alumni}<p>Past applicants reported delays when the form opened. They found it helpful to put the files in one folder and check their sizes in advance.</p></div>`,
  "booking",
);

const costs = part(
  "Plan your trip budget",
  `${planning}
<p>Start with your ${link("#summary", "course fee")}. Price the rest of your trip separately. These examples use figures shared by past students, reviewed on 30 December 2026. Their travel dates are unknown. Get current quotes before booking.</p>
<table class="cost-table"><caption>Illustrative costs per person, in addition to the course fee</caption>
<thead><tr><th scope="col">Expense</th><th scope="col">Example</th></tr></thead>
<tbody>
<tr><th scope="row">One night in Srinagar before the course</th><td>₹1,000</td></tr>
<tr><th scope="row">Shared return travel between Srinagar and Gulmarg</th><td>₹700–1,200</td></tr>
<tr><th scope="row">Extra for these two items</th><td>₹1,700–2,200</td></tr>
</tbody></table>
<p>Add travel to and from Srinagar, clothing you need and any nights after the course. Ask how many people the shared fare assumes and whether it covers the last stretch to campus.</p>`,
  "costs",
);

const travel = part(
  "Reach Gulmarg",
  `${official}
<p>IISM does not allow early check-in or late arrival. Check the reporting time in your joining instructions before choosing a connection.</p>
<p>According to ${source("reach")}, some winter taxis may need to stop at Tangmarg. Depending on road conditions and the vehicle, you may need to transfer to a vehicle with four-wheel drive or snow chains. Ask your driver whether a change is needed and who pays for it.</p>
<div class="alumni-note">${alumni}<p>Some students spent the previous night in Srinagar and shared a ride with classmates the next morning. Leave room in your plans for delays.</p></div>`,
  "travel",
);

const hours = [
  ["06:00", "Wake up", "Students got ready for the day in shared rooms."],
  ["08:00", "Breakfast", ""],
  ["09:00", "Meet the group", "The group lined up with skis and walked to the training slope."],
  ["09:30", "Morning session", "Warm-up and drills, with a break for kahwa, a local tea.", true],
  ["12:30", "Lunch", "Students walked back to campus and changed out of their ski boots."],
  ["14:00", "Afternoon session", "The group practised until about 16:00, then carried the skis back and cleared off the snow.", true],
  ["17:00", "Snacks", ""],
  ["18:00", "Evening programme", "Students remember talks, films and rehearsals for a cultural evening."],
  ["19:00", "Dinner", "Some played table tennis or billiards afterwards."],
  ["22:00", "Lights out", ""],
];
const day = part(
  "A training day",
  `${alumni}
<p class="day-lead">Past students remember about five hours on snow, split between two sessions.</p>
<p>This example is drawn from an alumni account. The dates of that batch are unknown. Your batch may follow a different timetable. All times are local.</p>
<div class="day-bar" aria-hidden="true"><span class="snow snow-morning"></span><span class="snow snow-afternoon"></span></div>
<ol class="timeline">${hours.map(([time, title, text, snow]) =>
    `<li${snow ? ' class="on-snow"' : ""}><span class="time">${time}</span><div><h3>${title}</h3>${text ? `<p>${text}</p>` : ""}</div></li>`).join("\n")}</ol>`,
  "day", "dark",
);

const skills = part(
  "On the slopes",
  `${alumni}
<p>Students described spending much of the lesson climbing back up on skis between runs. They remembered different drills at each level.</p>
<dl class="levels">
<div class="basic"><dt>Basic</dt><dd>Snowplough turns, kick turns and side slipping.</dd></div>
<div class="intermediate"><dt>Intermediate</dt><dd>Long and short parallel turns, with some cross-country skiing.</dd></div>
<div class="advanced"><dt>Advanced</dt><dd>Revisiting parallel turns and adding pole planting.</dd></div>
</dl>
<p>Past students also recall a slalom race, a certificate ceremony and a cultural evening. Ask IISM which skills your batch will practise and how they will be assessed.</p>`,
  "skills",
);

const living = part(
  "Campus life",
  `${official}
<p>IISM lists winter hot water hours of <strong>7–9 am and 8–10 pm</strong>. Ask separately about room heating. Personal heaters are prohibited. See ${source("water")} and ${source("hostel")}.</p>
<p>Plan to stay on campus throughout the course. In an emergency, IISM requires permission before leaving. See the ${source("register")} for the campus policy.</p>
<div class="alumni-note">${alumni}<p>Students said they had little time for work calls between sessions and evening activities. Before travelling, check mobile coverage with your provider and ask IISM about internet access.</p></div>
<h3 id="stay">Staying after the course</h3>
<p>Confirm your check-out time and arrange any extra nights separately. Ask for the price per person, room capacity, heating and hot water hours in writing.</p>`,
  "living",
);

const packing = part(
  "Packing list",
  `${official}
<p>Start with this selection from the ${source("clothing")}. Check your joining instructions for quantities. Ask IISM which protective equipment, including a helmet, you need to bring and what it provides.</p>
<div class="pair">
${checklist("Clothing", ["Warm base layers", "Windproof or waterproof jacket", "Warm socks and gloves", "Balaclava or cap", "Goggles or sunglasses", "Winter footwear"])}
${checklist("For your stay", ["Personal clothing and slippers", "Toiletries and lip balm", "Sun cream", "Water bottle", "Torch", "Medical fitness certificate for check-in"])}
</div>
<p>For the reporting requirement, see ${link("#booking", "How to apply")}. For equipment fitting, see ${link("/learn.html#packing", "AIP’s first-day guide")}.</p>`,
  "packing",
);

const next = part(
  "Check your batch",
  `<p>Confirm dates, costs and entry requirements with IISM before making travel arrangements.</p>
<div class="actions">${link(sources.register[1], "Read IISM’s instructions", "btn")}<a href="/opportunities.html">See course dates</a></div>
${evidence(iismGuide)}`,
  "apply",
);

export const iism = {
  "iism-course": [
    "IISM Gulmarg ski course: an alumni guide",
    "Check 2026–27 Gulmarg ski course fees and entry rules, plan your trip and see a sample training day described by past IISM students.",
    `${hero}<div class="guide">${summary + booking + costs + travel + day + skills + living + packing + next}</div>`,
  ],
};
