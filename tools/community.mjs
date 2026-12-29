import { site, categories, initiatives, statuses } from "../content/site.mjs";
import data from "../content/public-roadmap.json" with { type: "json" };
import { escape, intro, section, link, mail, rows, contact } from "./layout.mjs";
import { published, repository } from "./public.mjs";
import { options, filters } from "./filters.mjs";

export const roadmap = published(data);
export const cleanupPath = roadmap.some((i) => i.id === "cleanup") ? "/roadmap.html#cleanup" : "/ideas.html";
export const selected = (items) =>
  rows(items.map((i) => [link("/roadmap.html#" + i.id, i.title), i.progress]));
const offer = (item) => mail("I can help with " + item.title);
const list = !roadmap.length
  ? "<p>No ideas have been cleared for publication yet.</p>"
  : filters(
      "ideas",
      { Category: categories, Initiative: initiatives.map((i) => i[0]), Status: statuses },
      roadmap.map((i) => ({
        fields: { Category: i.category, Initiative: i.initiative, Status: i.status },
        html: `<article id="${i.id}"><p class="eyebrow">${i.status} · ${escape(i.initiative)} · ${i.category}</p>
<h3>${escape(i.title)}</h3><p>${escape(i.progress)}</p>
<div class="actions">${link(offer(i), "Offer to help")}${link("/ideas.html?topic=" + i.id, "Suggest an improvement")}${i.issue ? link("https://github.com/" + repository + "/issues/" + i.issue, "GitHub issue #" + i.issue) : ""}</div></article>`,
      })),
    );
if (site.whatsapp && !/^https:\/\/chat\.whatsapp\.com\/[a-zA-Z0-9_-]+$/.test(site.whatsapp))
  throw new Error("Check invitation");
const join =
  intro(
    "Community",
    "There’s more than one way to build winter sports in India.",
    "A correction from a rental shop can save someone a wasted trip. Start with the time you have. You don’t need a GitHub account.",
  ) +
  section(
    "Choose your part",
    rows([
      [
        "A few minutes",
        `${link("/ideas.html", "Share an idea")} or ${link(mail("Correction for AIP"), "correct a detail")}. Include the page and an official notice if you can.`,
      ],
      [
        "One small task",
        "Check one training date, translate a paragraph, test a mobile screen or add regional context. Researchers, local riders and first-timers will see different gaps.",
      ],
      [
        "Now and then",
        "Help with writing, social media, photography, filming, editing or graphic design. Ask about permissions before sending files.",
      ],
      [
        "Care for a local slope",
        `Read the ${link("/respect-the-mountains.html", "mountain guide")} and help shape the ${link(cleanupPath, "cleanup proposal")}. Which spots need attention, and who could collect the waste?`,
      ],
      [
        "An ongoing role",
        "Review skiing, snowboarding, coaching and mountain safety information in your area of expertise. Help organise an environmental project or event, introduce an athlete with permission or explore partnerships.",
      ],
      [
        "Lead a project",
        "Suggest a clear outcome and the time you can spare. Project management, legal and financial experience can help define responsibilities and limits.",
      ],
      [
        "Build the site",
        `UI and UX designers, accessibility testers and developers can start with the ${link("https://github.com/" + repository + "/blob/main/CONTRIBUTING.md", "contributor guide")}. Keep private material out of public issues.`,
      ],
    ]),
  ) +
  section(
    "Join the community",
    `<p>Tell Akshay what interests you and how often you’d like to help. Leave out phone numbers and private records. Group members may see your WhatsApp profile and number.</p>
<div class="actions">${link(site.whatsapp || mail("Please send me the AIP WhatsApp invitation"), site.whatsapp ? "Join on WhatsApp" : "Request a WhatsApp invite", "btn bright")}${link(mail("Volunteering with AIP"), "Volunteer by email", "btn outline")}</div>
<p>Questions? ${contact(site.email)} · ${link("/roadmap.html", "Find a proposal")}</p>`,
    "join",
    "dark",
  );

const form =
  intro(
    "Community ideas",
    "What should we build next?",
    "Think of the last time you struggled to find a lesson, equipment or a race notice. What would have made it easier?",
  ) +
  section(
    "Prepare a private email",
    `<div class="reading">
<p>Check the ${link("/roadmap.html", "current ideas")} first. You choose when to send. The founder sees your sender address. Leave out sensitive details.</p>
<p>Only anonymous summaries can be shared, with your permission and human review. We check duplicates privately. Email us to withdraw consent.</p>
<p>You can also write to ${contact(site.email)}.</p>
<form id="idea" hidden autocomplete="off">
<label>Idea title<input type="text" name="title" required maxlength="80" /></label>
<label>What problem are you experiencing?<textarea name="problem" required maxlength="450" rows="4"></textarea></label>
<label>What would you suggest?<textarea name="suggestion" required maxlength="450" rows="4"></textarea></label>
<label>Category<select name="category" required><option value="">Choose a category</option>${options(categories)}</select></label>
<label>Who would benefit?<input type="text" name="benefit" required maxlength="120" /></label>
<label>Location (optional)<input type="text" name="location" maxlength="90" /></label>
<label>Would you like to help?<select name="help"><option>Undecided</option><option>Yes</option><option>No</option></select></label>
<label>Name (optional)<input type="text" name="person" maxlength="65" /></label>
<label>Reply email (optional)<input type="email" name="email" maxlength="125" /></label>
<label class="check"><input type="checkbox" name="consent" /> I allow AIP to publish an anonymised summary after review (optional).</label>
<label hidden>Leave blank<input type="text" name="website" tabindex="-1" /></label>
<button class="btn" type="submit">Prepare draft</button>
</form>
<p role="status" id="notice" tabindex="-1"></p>
<div id="review" hidden><label>Private draft<textarea id="draft" rows="12" readonly></textarea></label>
<p>Review before sending. If the email app doesn’t open, paste the draft into a message to ${site.email}.</p>
<div class="actions"><a class="btn" id="compose" href="mailto:${site.email}">Open email app</a><button type="button" id="copy">Copy draft</button></div></div>
</div><script src="/js/ideas.js" defer></script>`,
  );

export const community = {
  community: [
    "Volunteer with AIP",
    "Help check courses, share local knowledge, translate a guide or join the Alpine India Project community.",
    join,
  ],
  roadmap: [
    "Public roadmap",
    "Search community proposals by category, initiative and status, and volunteer for a specific idea.",
    intro(
      "Public roadmap",
      "Ideas and progress.",
      "AIP’s starting proposals for community discussion. Suggestions carry no funding or delivery promise. Only reviewed summaries appear here. GitHub issue comments are public. Use the idea form for private suggestions.",
    ) + section("Find an idea", link("/ideas.html", "Propose something new") + list),
  ],
  ideas: [
    "Suggest an idea",
    "Prepare a private suggestion for Alpine India Project without signing into GitHub. Choose whether an anonymous summary may be shared.",
    form,
  ],
};
