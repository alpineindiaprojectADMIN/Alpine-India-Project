import { analytics } from "../content/analytics.mjs";
import { site, initiatives, reports } from "../content/site.mjs";
import { intro, link, rows, section, escape } from "./layout.mjs";
import { featured, calendar } from "./directories.mjs";
import { cleanupPath, selected, roadmap } from "./community.mjs";

const starts = [
  ["Start skiing", "/learn.html#ski", "M3 20 21 4M2 15 15 3M8 4l12 15M15 17l4-4M4 8l4 4"],
  [
    "Start snowboarding",
    "/learn.html#board",
    "M3 15 15 3Q18 0 21 3T21 9L9 21Q6 24 3 21T3 15ZM7 13l4 4m2-10 4 4",
  ],
  ["Find training", "/training.html", "M2 8l10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6M22 8v9"],
  [
    "For athletes",
    "/opportunities.html#athletes",
    "M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v6m-5 0h10",
  ],
  ["Contribute", "/community.html", "M12 8a4 4 0 1 0-8 0 4 4 0 1 0 8 0ZM1 21q0-6 7-6t7 6m4-14v8m-4-4h8"],
  ["AIP Academy", "/academy.html", "M2 5h20v14H2ZM10 9l5 3-5 3Z"],
  ["Weather and warnings", "/conditions.html", "M6 16a4 4 0 1 1 0-8 6 6 0 0 1 11 2 3 3 0 1 1 1 6ZM8 19v2m4-2v2m4-2v2"],
  ["See opportunities", "/opportunities.html", "M3 5h18v16H3ZM7 3v5M17 3v5M3 11h18M7 15h3m4 0h3"],
  ["Day checklist", "/conditions.html#checklist", "M5 3h14v18H5ZM8 8l1 1 2-2m2 1h3m-8 7 1 1 2-2m2 1h3"],
];
const home = `<section class="hero">
<video class="hero-video" muted loop playsinline preload="none" poster="/assets/images/ridge.jpg" aria-hidden="true">
<source src="/assets/videos/hero-video.mp4" type="video/mp4" />
</video>
<div class="page-width hero-content">
<p class="eyebrow">Winter sports in India</p>
<h1>India has the<br />mountains.<br /><em>Now we build the system.</em></h1>
<p class="lead">Find places to ski and snowboard, compare courses and help shape winter sports in India.</p>
<div class="actions">${link("/explore.html", "Explore winter sports in India", "btn bright")}${link("/community.html", "Help build AIP", "btn outline")}</div>
<div class="film"><a href="#mission"><span class="hero-scroll-arrow" aria-hidden="true">↓</span> Start here</a>
<button type="button" id="play" hidden>Play film</button>
<noscript><a href="/assets/videos/hero-video.mp4">Watch film</a></noscript></div>
</div></section>
<section id="mission" class="page-width start">
<p class="eyebrow">Where would you like to start?</p>
<div class="starts">${starts.map(([label, url, d]) => `<a href="${url}"><svg viewBox="0 0 24 24" width="27" height="27" aria-hidden="true"><path d="${d}"></path></svg>${label}<span aria-hidden="true">→</span></a>`).join("\n")}</div></section>
${section("Where to ride", featured + link("/explore.html", "All destinations"), "focus", "paper")}
<section class="band dark ridge-banner"><div class="page-width">
<p class="eyebrow">AIP Academy</p><h2>Respect the mountains</h2>
<p>A wrapper, an orange peel, a used hand warmer. What comes up the mountain with you should come back down.</p>
<div class="actions">${link("/respect-the-mountains.html", "Read the mountain guide", "btn bright")}${link("/academy.html#stewardship", "Watch two short lessons")}</div>
</div></section>
${section("Course notices", calendar(true) + link("/opportunities.html", "See dates and organisers"))}
<section class="split" id="stories">
<img loading="lazy" src="/assets/images/story-athletes.png" width="1200" height="675" alt="A ski racer leaning into a turn between gates" />
<div><p class="eyebrow">Why AIP exists</p><h2>What comes after the first lesson?</h2>
<p>India already has coaches, athletes and mountain communities doing this work. Finding the next course or a first competition can still take a dozen conversations. That’s where this small, founder-funded project begins.</p>
${link("/about.html#stories", "Read Akshay’s story")} · ${link("/vision.html", "Eight long-term ideas")}</div></section>
${section("On the drawing board", `<p>These are AIP proposals for community review. Which would make your next trip easier?</p>${selected(roadmap.filter((i) => ["rental", "calendar"].includes(i.id)))}${link("/roadmap.html", "Explore the roadmap")}`)}
${section(
  "The project so far",
  `<p>The website is live and research has begun. We’re checking course information and looking for local reviewers. No AIP trips or competitions are open for booking.</p>
<div class="actions">${link("/progress.html", "Project updates")}${link("/transparency.html", "How support works")}</div>
<div class="actions">${link("/community.html#join", "Join the community", "btn bright")}${link("/ideas.html", "Share an idea", "btn outline")}</div>`,
  "connect",
  "dark",
)}`;

const about =
  intro(
    "About AIP",
    "From Jhansi to the snow.",
    "I’m Akshay Gupta. I started snowboarding around the age of 30. It changed the questions I was asking about home.",
  ) +
  section(
    "Why I started Alpine India Project",
    `<div class="reading" id="stories">
<p>I grew up in Jhansi, Uttar Pradesh. These days I live near Munich, Germany, and work as a software engineer in cloud infrastructure, automation and DevOps. Away from the keyboard, I’m usually looking for a way to get outdoors.</p>
<p>As a late starter, I remember how much a simple answer helps. Where do I go? Is this course right for me? Who can tell me what I’ll need? With the Himalayas back home, I wondered why tracking down those answers for India could still be so hard.</p>
<p>I’m still working on my own freeriding. Organising sport taught me how much it helps to have someone make that first introduction.</p>
<p>I started AIP with my own time and money. I’d like to learn from the people already teaching, organising and competing in India, and make their knowledge easier to find, with their permission.</p>
${link("/community.html", "Tell me what you wish you’d known")}</div>`,
  ) +
  `<section class="split"><img loading="lazy" src="/assets/images/story-global-stage.png" width="720" height="406" alt="A delegation carrying the Indian flag in a stadium" /><div><p class="eyebrow">Mountain stories</p><h2>Before the start line</h2><p>What does it take to travel from a home slope to a race? We’d like to hear from athletes and local organisers. Ask before sharing anyone else’s story or photo.</p>${link("/community.html#join", "Get in touch")}</div></section>`;

function related(name) {
  const topic = roadmap.find((r) => r.initiative === name);
  return topic
    ? link("/roadmap.html#" + topic.id, "Related proposal")
    : link("/ideas.html", "Share an idea");
}
const vision =
  intro(
    "Our vision",
    "Eight directions for AIP.",
    "These are proposals at different stages. AIP is a small project, and these names describe work we could do with others.",
  ) +
  section(
    "Where you can help",
    initiatives
      .map(
        ([name, problem, help, status], i) =>
          `<article class="initiative"><p class="eyebrow">0${i + 1} · Alpine India</p><h3>${escape(name)}</h3><p>${problem}</p><p><strong>Today</strong> · ${status}</p><p>${help}</p>${related(name)}</article>`,
      )
      .join("\n"),
  ) +
  section(
    "Respect the mountains.",
    `<p>This applies to all eight ideas. Ask residents what a place can support. Stay on permitted ground, respect closures, take waste back and choose local services where possible. Snow cover varies. Keep travel plans flexible and avoid putting fragile slopes under pressure.</p>
<p>Before an event, plan shared transport, refill points, waste removal and a site check afterwards. Ask local groups how a cleanup would help. Document what changed before claiming an environmental benefit.</p>
${link("/respect-the-mountains.html#pledge", "Take the Mountain Pledge")} · ${link(cleanupPath, "Help shape a cleanup")} · ${link("/learn.html#risk", "Before leaving controlled terrain")}`,
    "nature",
    "dark",
  );

export function supportActions(verified) {
  const cup = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M3 22h16M7 2c-2 2 2 2 0 4m6-4c-2 2 2 2 0 4"/></svg>`;
  const label = cup + "Buy me a coffee";
  const button = verified
    ? `<a class="btn bright" href="${escape(site.support)}">${label}</a>`
    : `<button class="btn" type="button" aria-describedby="coffee-status" disabled>${label}</button>`;
  const status = verified ? "" : '<p id="coffee-status">Our Buy Me a Coffee page is currently unavailable.</p>';
  return `${status}<div class="actions">${button}${link("/community.html#join", "Other ways to help")}</div>`;
}

const transparency =
  intro(
    "Transparency",
    "Who makes the decisions?",
    "Akshay Gupta started AIP with personal time and funding to make winter sports information easier to find. The project has non-profit intentions. No registered charity or tax-exempt status is claimed.",
  ) +
  section(
    "How things work",
    rows([
      [
        "Today",
        `The founder reviews evidence, safety, time and cost before deciding which ideas to take forward. A repository administrator reviews changes before release. Anyone can ${link("/ideas.html", "propose a change")} or challenge a listing with a source.`,
      ],
      [
        "Open work",
        "Public guides, selected open-source software, awareness work, approved roadmap summaries and community research can be shared. Check the existing MIT licence for software and documentation. Photos, film and marks need separate permission. Participation and open software say nothing about legal charity status.",
      ],
      [
        "Private work",
        "Original submissions, consent records, volunteer details, payment records and sensitive discussions stay out of the public repository. Only summaries cleared for publication belong on the roadmap.",
      ],
      ...(analytics.cloudflareSiteToken ? [[
        "Website analytics",
        `AIP uses ${link("https://www.cloudflare.com/web-analytics/", "Cloudflare Web Analytics")} to see page views, referring websites, visitor countries and page load times. Cloudflare receives browser requests and measures traffic without analytics cookies. We exclude the Share an idea and Respect the mountains pages to keep drafts and pledges private. ${link("https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/", "How Cloudflare collects data")}`,
        "analytics",
      ]] : []),
      [
        "Resort maps and location",
        "The mobile app includes offline terrain and dated satellite views. Use My location to request a single position from your device. AIP shows the fix on the resort map for up to a minute. This button keeps the point on your device. Sharing a point in Snowpack requires a separate choice. Your device or browser may use its own location services. External maps open separately.",
        "mobile-maps",
      ],
      [
        "Weather and phone alerts",
        "The mobile app saves forecasts and alert choices on this device. Forecasts expire within 30 minutes. You can view an older copy for up to a day. A refresh sends two fixed resort points and your IP address to Open-Meteo. Auto-refresh is optional. Phone notifications are a separate choice. Cloudflare stores a private browser subscription, selected resort and alert settings for 90 days from your last save. Your browser’s push service delivers the messages. Use Weather alerts &amp; refresh to remove phone alerts before clearing browser data. Delivery can fail. These model estimates cannot replace official warnings. Opening Avalanche &amp; area advisories requests a shared list of district notices from AIP on Cloudflare without sending your position or account details.",
        "mobile-weather",
      ],
      [
        "AIP accounts and Snowpack",
        "Guest profiles and favourites stay on your device unless you choose to import them. In the private pilot, one sign-in covers Profile, favourites and Snowpack. Google verifies Google sign-in. AIP discards the Google token, email and photo. For email sign-in, the AIP account service forwards your email and password to Firebase. Firebase keeps your email, manages your password and sends verification and reset links. AIP keeps coded account and device identifiers, a password change timestamp for email logins, your chosen nickname, sport, home resort, favourites, connections and blocks on Cloudflare. A secure browser cookie and a device key let you stay signed in for up to seven days.",
        "snowpack",
      ],
      [
        "Sharing and deleting your account",
        "Friends and people involved in a request can see your nickname. Choose which friend can see a resort check-in. This manual check-in sends no GPS. Check-ins end at 6 pm India time, waves after 30 minutes, codes after 15 minutes and pending requests after a day. Expired records are hidden and scheduled for cleanup every 15 minutes. Sign out everywhere to end sessions and stop sharing. In Snowpack, use Privacy &amp; account to delete active account data and any linked Firebase login. Clearing local app data leaves the account intact. Cloudflare processes network requests and may retain database recovery copies.",
        "snowpack-sharing",
      ],
      [
        "Packs and ride plans",
        "Packs start private. An admin can show the pack name to other riders in the pilot. Some public packs let any pilot rider join immediately. Requests show your nickname to the admin for up to a day. Members can see nicknames, trip attendance, resorts, meeting places and times. Use a public meeting place. AIP keeps pack and trip details on Cloudflare. Leave to remove your membership, trips and reservations. Admins can delete a pack. Trips expire a day after the start.",
        "snowpack-packs",
      ],
      [
        "Optional GPS sharing",
        "Joining a pack leaves GPS off. In Map, open Snowpack map, choose people and confirm before sharing. AIP keeps your latest precise point, accuracy, time, resort and selected recipients on Cloudflare. A one-time point lasts up to 15 minutes even if you leave Map. Live sharing updates about once a minute while the map is open. Choose 15 minutes, one hour or until 6 pm India time. Leaving the map stops updates. The last live point expires within two minutes. Use Stop GPS sharing while online to remove it sooner. Recipients can copy points and may see an old point until they refresh. Expired points are scheduled for cleanup every 15 minutes. Recovery copies may remain.",
        "snowpack-gps",
      ],
      [
        "Mobile beta counts",
        "In the mobile web app, counting is off until you allow it. Cloudflare receives your connection, including your IP address. AIP stores daily totals for 90 days for app opens, first standalone launches, browser install signals, platform, version, resort selections, feature use and feedback buttons. No device ID, GPS, Help activity or invitation details are collected by these counters. Your browser stores your choice, the last active day and install markers. Turn counts off in Resorts to stop sharing and remove the markers. Earlier totals cannot be linked back to you.",
        "mobile-counts",
      ],
      [
        "Future possibilities",
        "Professional coaching, organised events, workshops, technology services, merchandise, sponsorships and commercial partnerships are options. None is announced here as an income stream. Travel, equipment and skilled work cost money. Coaches, guides, designers and developers deserve fair pay.",
      ],
      [
        "Before charging",
        "Any paid offer should identify its operator, price, responsibilities and commercial relationships. Accounts and reporting should be separate. We can’t promise every service will be free or commit future proceeds in advance.",
      ],
      [
        "Supporting AIP",
        `<p>Support is voluntary. It does not automatically qualify as a tax-deductible charitable donation. AIP makes no pledge about a particular use of future contributions.</p>${supportActions(site.supportVerified)}`,
        "support",
      ],
      [
        "Public reports",
        `${reports.length ? rows(reports) : "No financial report has been published. Future summaries should identify the period, income, costs and work delivered, without naming individual supporters."} ${link("/progress.html", "See progress")}`,
      ],
    ]),
  );
const progress =
  intro(
    "Project progress",
    "What’s happening at AIP?",
    "Founder’s update · December 2026. Proposals are separate from services you can use. No formal affiliations or federation recognition are implied.",
  ) +
  section(
    "Project notebook",
    rows([
      [
        "Available today",
        `The site is live. Awareness posts have been shared on ${link(site.instagram, "Instagram")}. A WhatsApp group has started. ${link("/community.html#join", "Request access")}.`,
      ],
      [
        "Currently working on",
        "Research and volunteer outreach have begun. Early conversations with athletes and others are helping identify the gaps in training information.",
      ],
      [
        "Exploring",
        "A documentary involving Gulmarg has reached early planning. Grassroots freeride events have come up in discussions. Neither is confirmed.",
      ],
      [
        "Long-term ambition",
        `A path from a first lesson to continued training and competition. ${link("/vision.html", "Read the eight proposals")} or ${link("/roadmap.html", "see progress by idea")}.`,
      ],
    ]),
  );
export const foundation = {
  index: [
    "Skiing and snowboarding in India",
    "Plan your first ski or snowboard trip in India. Compare destinations and courses, check snow forecasts and learn the basics with free videos.",
    home,
  ],
  about: [
    "About Akshay Gupta and AIP",
    "How a snowboarder from Jhansi started Alpine India Project and why the first lesson matters.",
    about,
  ],
  vision: [
    "Our vision",
    "Explore eight proposed directions for AIP, from education and responsible access to athlete development and the environment.",
    vision,
  ],
  progress: [
    "Project progress",
    "What’s available, what’s being researched and what remains a long-term idea for Indian winter sports.",
    progress,
  ],
  transparency: [
    "Funding and transparency",
    "Understand how this founder-funded community project works, how decisions are made and what voluntary support means.",
    transparency,
  ],
};
