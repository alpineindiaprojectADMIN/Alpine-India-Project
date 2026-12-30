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
const pair = (items, style = "") =>
  `<div class="pair ${style}">${items.map(([title, body]) => `<div><h3>${title}</h3>${body}</div>`).join("\n")}</div>`;
const warning = (title, text) => `<aside class="warning" aria-label="${title}"><h3>${title}</h3><p>${text}</p></aside>`;
const checklist = (title, items) =>
  `<fieldset class="day-list"><legend>${title}</legend>${items.map((item) => `<label class="item"><input type="checkbox" /> <span>${item}</span></label>`).join("\n")}</fieldset>`;

const hero = `<div class="band dark guide-hero"><div class="page-width">
<p class="eyebrow">Gulmarg · Jammu and Kashmir</p>
<h1>Inside the IISM ski course</h1>
<p class="lead">Thinking of spending 14 days at the Indian Institute of Skiing and Mountaineering (IISM)? Check the costs and entry rules, then see what past students remember about training in Gulmarg.</p>
<nav class="jump" aria-label="On this page"><a href="#summary">Fees</a> <a href="#booking">How to apply</a> <a href="#costs">Trip budget</a> <a href="#travel">Travel</a> <a href="#arrival">First two days</a> <a href="#day">A training day</a> <a href="#skills">Skills</a> <a href="#finale">Final days</a> <a href="#living">Campus life</a> <a href="#stay">After the course</a> <a href="#packing">Packing list</a> <a href="#tips">Bonus tips</a></nav>
</div>
<figure><img src="/assets/images/iism-campus.jpg" width="1600" height="1400" alt="The IISM building in Gulmarg, with green roofs, seen across a field of snow" /><figcaption>Photo: Sai Kumar</figcaption></figure></div>`;

const summary = part(
  "Course fees",
  `${official}
<p>For 2026–27, IISM lists these fees for skiing and snowboarding in Gulmarg. The published age range is 10–40. Instructor courses have separate terms.</p>
<div class="fees">${gulmargFeeBands.map(({ age, amount }) => `<p><strong>${amount}</strong> ${age}</p>`).join("")}</div>
<p>The fee covers accommodation, meals, training and ski equipment. Ask which items are issued for your batch before buying or renting gear.</p>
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
<div class="alumni-note">${alumni}<p>Seats go in one or two minutes, and the site usually crashes when booking opens. Do the slow work beforehand.</p>
${list([
    "Practise the form several times until you can fill it in quickly.",
    "Keep your files in one folder, already at the right size.",
    "Pay straight away from the link in your email, then upload the screenshot.",
    "Wait two to four weeks for the confirmation email.",
  ], "ul", "points")}</div>`,
  "booking",
);

const costs = part(
  "Plan your trip budget",
  `${planning}
<p>Start with your <a href="#summary">course fee</a>. Price the rest of your trip separately. These examples use figures shared by past students, reviewed on 30 December 2026. Get current quotes before booking.</p>
<table class="cost-table"><caption>Illustrative costs per person, in addition to the course fee</caption>
<thead><tr><th scope="col">Expense</th><th scope="col">Example</th></tr></thead>
<tbody>
<tr><th scope="row">One night in Srinagar before the course</th><td>₹1,000</td></tr>
<tr><th scope="row">Shared return travel between Srinagar and Gulmarg</th><td>₹700–1,200</td></tr>
<tr><th scope="row">Extra for these two items</th><td>₹1,700–2,200</td></tr>
</tbody></table>
<p>Add travel to and from Srinagar, clothing you need and any nights after the course. The shared fare assumes a group of seven or more and covers both vehicles, including the change at Tangmarg.</p>`,
  "costs",
);

const travel = part(
  "Reach Gulmarg",
  `${official}
<p>IISM does not allow early check-in or late arrival. Check the reporting time in your joining instructions before choosing a connection.</p>
<p>According to ${source("reach")}, some winter taxis may need to stop at Tangmarg. Depending on road conditions and the vehicle, you may need to transfer to a vehicle with four-wheel drive or snow chains. Ask your driver whether a change is needed and who pays for it.</p>
<div class="alumni-note">${alumni}<p>Come to Srinagar by flight, train or bus. ${link("https://www.newsonair.gov.in/vande-bharat-train-timetable-announced-for-jammu-srinagar-route-service-to-run-6-days-week/", "Vande Bharat trains")} run from Jammu Tawi and Katra, and take under five hours from Jammu.</p>
<p>Sleep in Srinagar the night before the course, so a delay won’t cost you the course. In the morning, choose your ride to IISM.</p>
${pair([
    ["Share a tempo traveller", `<p class="price">₹350–600 each</p><p>Travel with others from your batch and split the cost. This is the total for both vehicles in a group of seven or more.</p>`],
    ["Take the bus and a shared cab", `<p class="price">₹100–150 each</p><p>The local bus to Tangmarg is about ₹50 and a shared cab on to Gulmarg is ₹50–100. Allow three hours. The cabs get very crowded.</p>`],
  ], "options")}</div>`,
  "travel",
);

const arrival = part(
  "Your first two days",
  `${alumni}
<p><strong>Check in.</strong> Staff verify your documents, including your medical fitness certificate, and issue your ID card. You’re then given your room. Most have six beds and an attached washroom.</p>
<p><strong>Collect your gear</strong> that evening or the next day. Wear the windcheater on the slope and whenever you leave campus.</p>
<p><strong>Walk around Gulmarg</strong> on the second morning. It’s about 5 km, to help you acclimatise. You get 45 to 50 minutes in the market, so buy anything you forgot.</p>`,
  "arrival",
);

const hours = [
  ["06:00", "Wake up", ""],
  ["08:00", "Breakfast", ""],
  ["09:00", "Fall in, on time", "Line up outside with your instructor’s group, fully dressed, with your skis. Then walk 10 to 15 minutes to the slope in ski boots. They’re stiff and slippery, and the road gets icy, so walk with extreme care."],
  ["09:30", "Morning session", "Warm up, then train with a break for kahwa, a local tea. IISM staff keep drinking water at the slope. The general slopes only have a urinal, so use the washroom before you leave campus.", true],
  ["12:30", "Lunch", "Leave your skis at the slope, walk back and change out of your ski boots."],
  ["14:00", "Afternoon session", "Train until about 16:00, with another kahwa break. Carry your skis back and clear the snow off your gear before going in.", true],
  ["17:00", "Snacks", ""],
  ["18:00", "Evening programme", "Talks and films on avalanches, equipment and skiing in the conference hall. Later in the course, you prepare for the cultural night."],
  ["19:00", "Dinner", "Then table tennis, billiards or rest."],
  ["22:00", "Lights out", ""],
];
const day = part(
  "A training day",
  `${alumni}
<p class="day-lead">About five hours on snow, split between two sessions.</p>
<p>Your batch may follow a slightly different timetable.</p>
<div class="day-bar" aria-hidden="true"><span class="snow snow-morning"></span><span class="snow snow-afternoon"></span></div>
<ol class="timeline">${hours.map(([time, title, text, snow]) =>
    `<li${snow ? ' class="on-snow"' : ""}><span class="time">${time}</span><div><h3>${title}</h3>${text ? `<p>${text}</p>` : ""}</div></li>`).join("\n")}</ol>
<h3>A session off the slopes</h3>
<p>If time permits, IISM swaps one ski session for a visit to the Army’s High Altitude Warfare School and the Gulmarg Army Museum. The museum, also called Gul-A-Seum, was built by the Army’s Dagger Division.</p>`,
  "day", "dark",
);

const skills = part(
  "On the slopes",
  `${alumni}
<dl class="levels">
<div class="basic"><dt>Basic</dt><dd>${list(["Controlled fall", "Snowplough", "Snowplough turns", "Kick turns", "Side slipping", "Stem turns", "Uphill swing", "Basic swing"], "ol", "steps skills")}
<p>You learn these in order. The last three come near the end and get less time.</p></dd></div>
<div class="intermediate"><dt>Intermediate</dt><dd>${list(["Basic swing", "Long parallel turns", "Short parallel turns", "Downhill swing", "Side slip garland"], "ol", "steps skills")}</dd></div>
<div class="advanced"><dt>Advanced</dt><dd><p>All the Intermediate techniques again, but this time with pole planting.</p></dd></div>
</dl>
<p>Intermediate and Advanced students also learn <strong>Langlauf</strong>, or cross-country skiing, together. You walk, run and skate on skis over flat ground. It’s a recent addition to the course.</p>
${warning("You earn every run", "Whatever your level, be ready to climb. Beginners don’t use the lift, and Intermediate and Advanced groups rarely do. You walk up the slope on your skis with the duck walk, also called herringbone, or by sidestepping. Then you ski down and climb again. It’s tiring, and it’s the reality of the course.")}
<h3>The test and your grade</h3>
<p>The Basic test covers snowplough turns, kick turns, stem turns, uphill swing and basic swing. Intermediate and Advanced students are tested on everything listed for their level, and on Langlauf.</p>
<p>Most students get an A. Missing more than two sessions, turning up late, poor discipline or weak technique can mean a B. Your grade decides which level you can <a href="#booking">apply for next</a>.</p>`,
  "skills",
);

const finale = part(
  "The final days",
  `${alumni}
${list([
    "<strong>The test.</strong> You ski for your grade.",
    "<strong>The slalom race.</strong> You race down through turns marked by poles. It’s great fun.",
    "<strong>The Langlauf test.</strong> This one is for Intermediate and Advanced students.",
    "<strong>The certificate ceremony.</strong> A guest official hands out the certificates and awards. Every level has positions for technique and slalom. Intermediate and Advanced also have an award for Langlauf.",
    "<strong>The cultural night.</strong> Students put on the programme they’ve been preparing in the evenings.",
  ], "ol", "steps")}
<h3>Ski Phase 1 before you go home</h3>
<p>On your last morning, you’re free to leave after breakfast. Rent skis in Gulmarg market for ₹600–800 and buy a Gondola Phase 1 day pass for about ₹1,250. Prices change, so check them on the day. By now, some beginners ski it seven or eight times in a day. Rent a helmet too, and ask your instructor which open runs suit you.</p>`,
  "finale",
);

const living = part(
  "Campus life",
  `${official}
<p>IISM lists winter hot water hours of <strong>7–9 am and 8–10 pm</strong>. Personal heaters are prohibited. See ${source("water")} and ${source("hostel")}.</p>
<p>Plan to stay on campus throughout the course. In an emergency, IISM requires permission before leaving. See the ${source("register")} for the campus policy.</p>
<div class="alumni-note">${alumni}
${pair([
    ["Room heating", "<p>It runs for a few hours in the morning and evening, and goes off overnight. Carry thermals.</p>"],
    ["Food", "<p>Vegetarian and non-vegetarian meals follow a fixed menu on the notice board.</p>"],
    ["Working from home", "<p>Take proper leave instead. The course fills your day, the only free time is after dinner, and by then you’re tired.</p>"],
    ["Wi-Fi", `<p>IISM doesn’t provide Wi-Fi. Sort out your <a href="#tips">phone and SIM</a> before you travel.</p>`],
  ])}</div>
${warning("No phones or cameras on the slopes", "This is strict. You can take them for one session near the end of the course, around the test, to get your photos and videos. Only one or two people get permission to film during training, to make the course documentary. Drones need permission too.")}`,
  "living",
);

const stay = part(
  "Staying in Gulmarg after the course",
  `${alumni}
<p>Planning a few more days in Gulmarg? Book your stay early. Rooms are expensive and prices can shoot up in the season. Form a group with others who are staying too, and share the cost.</p>
<h3>JKTDC is a good cheaper option</h3>
<p>Jammu and Kashmir’s tourism corporation runs ${link("https://www.jktdc.co.in/CityHotels.aspx?Cid=3", "huts and a dormitory in Gulmarg")}. In the dorm, 18 people share one room and one washroom. If you can, book a deluxe room, or a hut with one, two or four bedrooms to suit your group, and split the cost.</p>
${warning("Water is a problem in any JKTDC stay", "Past students found no running water in the dorm, the deluxe rooms or the huts. Water is limited to two drums, one hot and one cold.")}`,
  "stay",
);

const packing = part(
  "Packing list",
  `${official}
<p>This selection is from the ${source("clothing")}, with a helmet and blister plasters added by past students. Check your joining instructions for quantities.</p>
<div class="pair">
${checklist("Clothing", ["Warm base layers", "Windproof or waterproof jacket", "Warm socks and gloves", "Balaclava or cap", "Goggles or sunglasses", "Waterproof shoes with good grip", "Helmet (good to have)"])}
${checklist("For your stay", ["Personal clothing and slippers", "Toiletries and lip balm", "Sun cream", "Water bottle", "Torch", "Blister plasters", "Medical fitness certificate for check-in"])}
</div>
<p>For the reporting requirement, see <a href="#booking">How to apply</a>. For equipment fitting, see <a href="/learn.html#packing">AIP’s first-day guide</a>.</p>
<div class="alumni-note">${alumni}
${pair([
    ["Bring or rent a helmet", "<p>As of 2026, IISM doesn’t provide helmets. Wear one for safety, even when you aren’t skiing. You walk to and from the slopes in ski boots, which have no grip. The roads and steps can be icy, so it’s easy to slip and fall.</p>"],
    ["Look after your feet", "<p>Wear one pair of tall ski socks at a time inside your ski boots. Try the boots on with them when you collect your gear, and tell your instructor if your feet go numb, hurt badly or slip at the heel. Ski boots can give you blisters, so keep plasters with you. Dry your socks and gloves every evening.</p>"],
  ])}</div>`,
  "packing",
);

const tips = part(
  "Bonus tips",
  `${alumni}
${[
    ["The form may reject your mobile number", "This is a known issue with the IISM application form, reported by applicants over the last two years. It can happen at the last step, even with a number you’ve never used before, and you then have to go back and fill in the form again. Be ready for it."],
    ["Prepaid SIMs from other states don’t work in Kashmir", "Convert your Airtel or Jio number to postpaid at a store before you travel, or buy a prepaid SIM in Srinagar for about ₹350–500."],
    ["Don’t get locked out of UPI", "If you take out your prepaid SIM to use a local one, PhonePe or Google Pay may ask you to log in again. The OTP goes to your main number, which has no network in Kashmir, so you’re locked out until you leave. Convert to postpaid, or leave your main SIM in the phone. Carry some cash either way."],
    ["Forgot something? Try the tuck shop", "Any essentials you missed could also be found at the tuck shop in the IISM basement, including jackets, ski trousers and goggles. The shopkeeper can bring items from Tangmarg on request. Don’t rely on it, as things may not be available and prices can be a little higher than usual."],
    ["Shop for ski clothes in Tangmarg", "The market sells ski trousers and jackets, mostly thrifted, from about ₹500. A good pair can last the whole course. Check the stitching and waterproofing before you buy."],
  ].map(([title, text]) => `<h3>${title}</h3><p>${text}</p>`).join("\n")}`,
  "tips",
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
    `${hero}<div class="guide">${summary + booking + costs + travel + arrival + day + skills + finale + living + stay + packing + tips + next}</div>`,
  ],
};
