import { sources } from "../content/guide.mjs";
import { evidence } from "./directories.mjs";
import { link, section } from "./layout.mjs";

// First-hand alumni experience. Official rules and fees come from IISM.
// Attendance dates, limits and open questions are in docs/research-sources.md.
// A word joiner keeps price ranges on one line.
const part = (title, body, id, style = "") =>
  section(title, `<div class="guide-body">${body.replace(/(₹[\d,]+)–(?=\d)/g, "$1\u2060–\u2060")}</div>`, id, style);
const list = (items, tag = "ul", style = "") =>
  `<${tag} class="${style}">${items.map((item) => `<li>${item}</li>`).join("\n")}</${tag}>`;
const pair = (items, style = "") =>
  `<div class="pair ${style}">${items.map(([title, body]) => `<div><h3>${title}</h3>${body}</div>`).join("\n")}</div>`;
// Two columns that stack independently, so a long item leaves no gap beside it.
const stacks = (...columns) =>
  `<div class="pair">${columns.map((items) => `<div class="stack">${items.map(([title, body]) => `<div><h3>${title}</h3>${body}</div>`).join("\n")}</div>`).join("\n")}</div>`;
const warning = (title, text) => `<aside class="warning" aria-label="${title}"><h3>${title}</h3><p>${text}</p></aside>`;
const checklist = (title, items) =>
  `<fieldset class="day-list"><legend>${title}</legend>${items.map((item) => `<label class="item"><input type="checkbox" /> <span>${item}</span></label>`).join("\n")}</fieldset>`;

const hero = `<div class="band dark guide-hero"><div class="page-width">
<h1>Inside the IISM ski course</h1>
<p class="lead">Past students on getting a seat, reaching Gulmarg and living through fourteen days of ski school.</p>
<nav class="jump" aria-label="On this page"><a href="#booking">Get your seat</a> <a href="#costs">Costs</a> <a href="#travel">Reach Gulmarg</a> <a href="#day">A training day</a> <a href="#living">Campus life</a> <a href="#stay">After the course</a> <a href="#packing">Packing list</a></nav>
</div>
<figure><img src="/assets/images/iism-campus.jpg" width="1024" height="424" alt="The IISM building in Gulmarg, with snow on its sloping roofs" /></figure></div>`;

const summary = part(
  "Know this first",
  `<div class="fees"><p><strong>₹10,000</strong> if you’re under 25</p><p><strong>₹20,000</strong> if you’re 25 or over</p></div>
<p>The fee covers your bed, meals, training, skis, boots, poles and a windcheater.</p>
${list([
    "Seats go in one or two minutes, so prepare before booking opens.",
    "Reach Srinagar the day before. IISM doesn’t accept early or late arrivals.",
    "Prepaid SIMs from other states don’t work in Kashmir.",
    "You climb the slope on your skis for most runs, so come fit.",
    "Take proper leave. You won’t have time to work from home.",
    "The heating goes off overnight. Carry thermals.",
  ], "ul", "points")}
<p class="meta">Fees are for the 2026–27 Gulmarg skiing and snowboarding courses. Instructor courses have separate terms.</p>
<p>IISM also runs ski courses at Kargil. This guide is the first-hand experience of trainees at Gulmarg, so the fees, travel and campus details may be a little different at Kargil.</p>`,
  "summary",
);

const booking = part(
  "Get your seat",
  `<p>The site usually crashes when booking opens. Once it loads, you’re racing everyone else, so do the slow work beforehand.</p>
${list([
    "<strong>Practise the form</strong> several times until you can fill it in quickly.",
    "<strong>Keep your files in one folder</strong>, already at the right size.",
    "<strong>Submit</strong> and wait for “application submitted successfully”.",
    "<strong>Pay straight away</strong> from the link in your email, then upload the screenshot.",
    "<strong>Wait two to four weeks</strong> for the confirmation email.",
  ], "ol", "steps")}
${pair([
    ["Images under 500 KB", `<p class="meta">JPG or PNG</p>${list(["Your photo", "Your signature", "A parent or guardian’s signature, even if you’re an adult"], "ul", "points")}`],
    ["Certificates, up to 1 MB on the form", `<p class="meta">JPG, PNG or PDF</p>${list(["10th mark sheet or birth certificate", "Education certificate", "Last ski certificate, for Intermediate and Advanced"], "ul", "points")}`],
  ])}
<p>IISM’s written instructions ask for images under 500 KB for every file, so that’s the safest size for certificates too.</p>
${warning("The form may reject your mobile number", "This can happen at the last step, even with a number you’ve never used before. You then have to go back and fill in the form again.")}`,
  "booking",
);

const costs = part(
  "What it costs",
  `<table class="cost-table"><caption>Per person, from Srinagar and back</caption>
<thead><tr><td></td><th scope="col">Under 25</th><th scope="col">25 or over</th></tr></thead>
<tbody>
<tr><th scope="row">Course fee</th><td>₹10,000</td><td>₹20,000</td></tr>
<tr><th scope="row">One hostel night in Srinagar</th><td>₹1,000</td><td>₹1,000</td></tr>
<tr><th scope="row">Shared ride to IISM and back</th><td>₹700–1,200</td><td>₹700–1,200</td></tr>
</tbody></table>
<p>Add your journey to Srinagar and any clothing you need. Travel and stay prices change with the season.</p>
<p>Before you pay, get the refund terms in writing, because IISM’s pages describe them differently. If there isn’t enough snow, other outdoor activities can replace skiing.</p>`,
  "costs",
);

const travel = part(
  "Reach Gulmarg",
  `<p>Come to Srinagar by flight, train or bus. ${link("https://www.newsonair.gov.in/vande-bharat-train-timetable-announced-for-jammu-srinagar-route-service-to-run-6-days-week/", "Vande Bharat trains")} run from Jammu Tawi and Katra, and take under five hours from Jammu.</p>
<p>Sleep in Srinagar the night before the course. You adjust to the altitude, and a delay won’t cost you the course. In the morning, choose your ride to IISM.</p>
${pair([
    ["Share a tempo traveller", `<p class="price">₹350–600 each</p><p>Travel with others from your batch and split the cost. This price needs a group of seven or more, and it’s the total for both vehicles, including the change at Tangmarg.</p>`],
    ["Take the bus and a shared cab", `<p class="price">₹100–150 each</p><p>The local bus to Tangmarg is about ₹50 and a shared cab on to Gulmarg is ₹50–100. Allow three hours. The cabs get very crowded.</p>`],
  ], "options")}
${warning("Vehicles are changed at Tangmarg", "Even if your driver agrees to go all the way to Gulmarg, you change to a local cab or jeep at Tangmarg, which is paid separately. Agree with your driver who pays for it before you leave Srinagar.")}`,
  "travel",
);

const arrival = part(
  "Your first two days",
  `<p><strong>Check in.</strong> Staff verify your documents, including a recent medical fitness certificate, and issue your ID card. You’re then given your room. Most have six beds and an attached washroom.</p>
<p><strong>Collect your gear</strong> that evening or the next day. Wear the windcheater on the slope and whenever you leave campus.</p>
<p><strong>Walk around Gulmarg</strong> on the second morning. It’s about 5 km, to help you acclimatise. You get 45 to 50 minutes in the market, so buy anything you forgot. After that, you need permission to leave campus.</p>`,
  "arrival",
);

const hours = [
  ["6:00", "Wake up", "Hot water comes on."],
  ["8:00", "Breakfast", ""],
  ["9:00", "Fall in, on time", "Line up outside with your instructor’s group, fully dressed, with your skis. Then walk 10 to 15 minutes to the slope in ski boots. They’re stiff and slippery, and the road gets icy, so walk with extreme care."],
  ["9:30", "First session", "Warm up, then train with a kahwa break. IISM staff keep drinking water at the slope. The general slopes only have a urinal, so use the washroom before you leave campus.", true],
  ["12:30", "Lunch", "Leave your skis at the slope, walk back and change out of your ski boots."],
  ["2:00", "Second session", "Train until 4:00, with another kahwa break. Carry your skis back and clear the snow off your gear before going in.", true],
  ["5:00", "Snacks", ""],
  ["6:00", "Conference hall", "Talks and films on avalanches, equipment and skiing. Later in the course, you prepare for the cultural programme."],
  ["7:00", "Dinner", "Then table tennis, billiards or rest."],
  ["10:00", "Lights out", ""],
];
const day = part(
  "A training day",
  `<p class="day-lead">About five hours on snow, between a 6 am start and lights out at 10 pm.</p>
<div class="day-bar" aria-hidden="true"><span class="snow snow-morning"></span><span class="snow snow-afternoon"></span></div>
<ol class="timeline">${hours.map(([time, title, text, snow]) =>
    `<li${snow ? ' class="on-snow"' : ""}><span class="time">${time}</span><div><h3>${title}</h3>${text ? `<p>${text}</p>` : ""}</div></li>`).join("\n")}</ol>
<h3>A session off the slopes</h3>
<p>If time permits, IISM swaps one ski session for a visit to the Army’s High Altitude Warfare School and the Gulmarg Army Museum. The museum, also called Gul-A-Seum, was built by the Army’s Dagger Division.</p>`,
  "day", "dark",
);

const skills = part(
  "What you’ll learn",
  `<dl class="levels">
<div class="basic"><dt>Basic</dt><dd><span class="meta">Green windcheater</span>
${list(["Controlled fall", "Snowplough", "Snowplough turns", "Kick turns", "Side slipping", "Stem turns", "Uphill swing", "Basic swing"], "ol", "steps skills")}
<p>You learn these in order. The last three come near the end and get less time.</p></dd></div>
<div class="intermediate"><dt>Intermediate</dt><dd><span class="meta">Orange windcheater</span>
${list(["Basic swing", "Long parallel turns", "Short parallel turns", "Downhill swing", "Side slip garland"], "ol", "steps skills")}</dd></div>
<div class="advanced"><dt>Advanced</dt><dd><span class="meta">Red windcheater</span>
<p>All the Intermediate turns and swings again, this time with pole planting.</p></dd></div>
</dl>
<p>Intermediate and Advanced students also learn <strong>Langlauf</strong>, or cross-country skiing, together. You walk, run and skate on skis over flat ground. It’s a recent addition to the course.</p>
${warning("You earn every run", "Whatever your level, be ready to climb. Beginners don’t use the lift, and Intermediate and Advanced groups rarely do. You walk up the slope on your skis with the duck walk, also called herringbone, or by sidestepping. Then you ski down and climb again. It’s tiring, and it’s the reality of the course.")}
<h3>The test and your grade</h3>
<p>The Basic test covers snowplough turns, kick turns, stem turns, uphill swing and basic swing. Intermediate and Advanced students are tested on everything listed for their level, and on Langlauf.</p>
<p>Most students get an A. Missing more than two sessions, turning up late, poor discipline or weak technique can mean a B. You need an A or B in Basic to join Intermediate, and an A in Intermediate to join Advanced.</p>`,
  "skills",
);

const finale = part(
  "The final days",
  `${list([
    "<strong>The test.</strong> You ski for your grade.",
    "<strong>The slalom race.</strong> You race down through turns marked by poles. It’s great fun.",
    "<strong>The Langlauf test.</strong> This one is for Intermediate and Advanced students.",
    "<strong>The certificate ceremony.</strong> A guest official hands out the certificates and awards. Every level has positions for technique and slalom. Intermediate and Advanced also have an award for Langlauf.",
    "<strong>The cultural night.</strong> Students put on the programme they’ve been preparing in the evenings.",
  ], "ol", "steps")}
<h3>Ski Phase 1 before you go home</h3>
<p>On your last morning, you’re free to leave after breakfast. Rent skis in Gulmarg market for ₹600–800 and buy a Gondola Phase 1 day pass for about ₹1,250. By now, some beginners ski it seven or eight times in a day. Rent a helmet too, and ask your instructor which open runs suit you.</p>`,
  "finale",
);

const living = part(
  "Campus life",
  stacks([
    ["Heating and hot water", "<p>Both run from about 6 to 8 in the morning and 6 to 10 in the evening.</p>"],
    ["Food", "<p>Vegetarian and non-vegetarian meals follow a fixed menu on the notice board.</p>"],
    ["Working from home", "<p>Take proper leave instead. The course fills your day, the only free time is after dinner, and by then you’re tired.</p>"],
    ["Phone", "<p>Convert your Airtel or Jio number to postpaid at a store before you travel, or buy a prepaid SIM in Srinagar for about ₹350–500. There’s no student Wi-Fi.</p>"],
  ], [
    ["Payments", "<p>UPI works, but be careful if your main SIM is still prepaid. If you take it out to use a local SIM, PhonePe or Google Pay may ask you to log in again. The OTP goes to your main number, which has no network in Kashmir, so you’re locked out until you leave. Convert to postpaid before you travel, or leave your main SIM in the phone. Carry some cash either way.</p>"],
    ["Medical help", "<p>IISM has a nursing assistant, not a doctor. Gulmarg is at high altitude, so consult the nursing assistant before you take your own medicines. If you take something regularly, tell them on the first day so you don’t miss a dose.</p>"],
  ]) + warning("No phones or cameras on the slopes", "This is strict. You can take them for one session near the end of the course, around the test, to get your photos and videos. Only one or two people get permission to film during training, to make the course documentary. Drones need permission too."),
  "living",
);

const stay = part(
  "Staying in Gulmarg after the course",
  `<p>Planning a few more days or a week in Gulmarg? Book your stay early. Rooms are expensive and prices can shoot up in the season. Form a group with others who are staying too, and share the cost.</p>
<h3>JKTDC is a good cheaper option</h3>
<p>Jammu and Kashmir’s tourism corporation runs ${link("https://www.jktdc.co.in/CityHotels.aspx?Cid=3", "huts and a dormitory in Gulmarg")}.</p>
<p><strong>A heads-up on the dorm:</strong> the cheapest bed comes with problems. 18 people share one room and one washroom. If you can, book a deluxe room, or a hut with one, two or four bedrooms to suit your group, and split the cost.</p>
${warning("Water is a problem in all of them", "Past students found no running water at JKTDC, whether in the dorm, the deluxe rooms or the huts. You get two drums, one cold and one hot. The hot drum has an electric heater left inside it, so have it switched off and unplugged before you touch the water.")}`,
  "stay",
);

const packing = part(
  "Packing list",
  `<div class="pair">
<div class="stack">${checklist("On the slope", ["Waterproof insulated gloves, plus a spare pair if you can", "Waterproof ski trousers", "Fleece or light insulating layer", "Two sets of thermals, not cotton", "Three pairs of tall ski socks", "Balaclava or neck warmer, and a warm cap", "Goggles (Category 3 from Decathlon is enough to start)", "Helmet (good to have, as IISM doesn’t usually give skiers one)", "Sunscreen and lip balm", "Thermos", "Pocket snacks"])}
${checklist("Extra for snowboarders", ["Snowboard wrist guards", "Padded shorts", "Soft knee pads"])}</div>
<div class="stack">${checklist("On campus", ["Warm jacket for evenings and travel", "Everyday warm clothes, with one pair of jeans at most", "Winter boots with good grip, for the icy steps outside", "Slippers and regular socks", "Towel, toiletries and detergent", "Your regular medicines and blister plasters", "Charger, power bank and torch", "Small padlock (optional)", "Some cash"])}
${checklist("Documents", ["Latest medical fitness certificate from a general physician", "Government ID", "Confirmation email and payment receipt", "Copies of the documents you uploaded"])}</div>
</div>
<h3>Keep your feet warm and dry</h3>
<p>Wear one pair of socks at a time inside your ski boots. Try the boots on with them when you collect your gear, and tell your instructor if your feet go numb, hurt badly or slip at the heel. Dry your socks and gloves every evening. Personal heaters aren’t allowed in the rooms.</p>
<h3>Keep a snack in your jacket</h3>
<p>Climbing burns a lot of energy. Carry protein bars, or make protein laddus with nuts at home. Keep one in your jacket pocket and have a bite on the slope when you feel low. Bring the wrappers back with you.</p>
<h3>Spend less in Tangmarg</h3>
<p>The market sells ski trousers and jackets from about ₹500, and a good pair lasts several seasons. Check the stitching and waterproofing before you buy. The tuck shop in the IISM basement also sells ski trousers and goggles.</p>`,
  "packing",
);

const memory = part(
  "Is it worth it?",
  `<p class="day-lead">Yes. You’ll remember your first IISM course for the rest of your life.</p>
<p>For fourteen days you share the slopes, a room and a lot of laughs with people you’ve only just met. You climb together, fall together and get better together. The tiring days are part of what makes it special.</p>`,
  "memory",
);

const next = part(
  "Ready to apply?",
  `<div class="actions">${link(sources.register[1], "IISM registration", "btn")}<a href="/opportunities.html">See course dates</a> <a href="/learn.html">First-day guide</a></div>
${evidence({ name: "IISM alumni guide", checked: "2026-12-30", sources: ["schedule", "admission", "register", "clothing", "hostel", "reach"] })}
<p class="meta">AIP has no affiliation with IISM. Confirm fees, dates and rules with the institute.</p>`,
  "apply",
);

export const iism = {
  "iism-course": [
    "IISM Gulmarg ski course: an alumni guide",
    "Past students share how to book the 14-day IISM ski course in Gulmarg, what it costs, how to get there, the daily routine and what to pack.",
    `${hero}<div class="guide">${summary + booking + costs + travel + arrival + day + skills + finale + living + stay + packing + memory + next}</div>`,
  ],
};
