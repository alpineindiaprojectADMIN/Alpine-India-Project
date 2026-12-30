import { pageMetrics } from "./analytics.mjs";
import { analytics } from "../content/analytics.mjs";
import { site } from "../content/site.mjs";
export const origin = "https://alpineindiaproject.com";
const brand = "Alpine India Project";
const identity = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: brand,
  alternateName: "AIP",
  url: origin + "/",
  publisher: {
    "@type": "Organization",
    name: brand,
    url: origin + "/",
    logo: origin + "/assets/logos/logo.png",
  },
};
export const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const arrow = '<span aria-hidden="true">↗</span>';
export const mail = (subject) => "mailto:" + site.email + "?subject=" + encodeURIComponent(subject);
export const link = (to, label, style = "") =>
  `<a href="${escape(to)}" class="${style}">${escape(label)} ${arrow}</a>`;
export const section = (title, body, id = "", style = "") => `
<section ${id ? `id="${id}"` : ""} class="band ${style}"><div class="page-width">
<h2>${escape(title)}</h2>
${body}
</div></section>`;
export const intro = (label, title, description, actions = "") => `<div class="intro"><div class="page-width">
<p class="eyebrow">${label}</p><h1>${title}</h1>
<p class="lead">${description}</p>${actions ? `<div class="actions">${actions}</div>` : ""}</div></div>`;
export const rows = (entries) =>
  entries
    .map(
      ([name, copy, id]) =>
        `<div class="row"${id ? ` id="${id}"` : ""}><h3>${name}</h3><div>${copy}</div></div>`,
    )
    .join("\n");
export const contact = (label = "Email") => `<a href="mailto:${site.email}">${label}</a>`;
const supportPath = "/transparency.html#support";
const nav = {
  explore: "Explore",
  learn: "Learn",
  opportunities: "Opportunities",
  vision: "Our vision",
  community: "Community",
  about: "About",
};
const other = {
  academy: "AIP Academy",
  "respect-the-mountains": "Respect the mountains",
  conditions: "Weather and warnings",
  training: "Training institutes",
  "iism-course": "IISM course guide",
  roadmap: "Roadmap",
  progress: "Progress",
  transparency: "Transparency",
  ideas: "Share an idea",
};
export const path = (slug) => (slug === "index" ? "/" : "/" + slug + ".html");
export function page(slug, title, description, content) {
  const url = origin + path(slug);
  const metrics = pageMetrics(slug);
  const links = (routes) =>
    Object.entries(routes)
      .map(
        ([key, label]) =>
          `<a href="${path(key)}"${key === slug ? ' aria-current="page"' : ""}>${label}</a>`,
      )
      .join("\n");
  const script = { academy: "academy", conditions: "forecast", "respect-the-mountains": "pledge" }[slug];
  const name = escape(title + " | " + brand);
  const siteIdentity = slug === "index"
    ? '\n  <script type="application/ld+json">' + JSON.stringify(identity).replaceAll("<", "\\u003c") + "</script>"
    : "";
  return `<!DOCTYPE html>
<!-- Generated with npm run build. Edit content and tools instead. -->
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${name}</title>
  <meta name="description" content="${escape(description)}" />
  <meta name="author" content="${escape(brand)}" />
  <meta name="referrer" content="no-referrer" />${metrics.verification}
  <meta http-equiv="Content-Security-Policy" content="default-src 'self';${metrics.policy} style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; object-src 'none'; base-uri 'none'; form-action 'none'" />
  <link rel="canonical" href="${url}" />${siteIdentity}
  <meta property="og:site_name" content="${escape(brand)}" />
  <meta property="og:title" content="${name}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${url}" />
  <meta property="og:description" content="${escape(description)}" />
  <meta property="og:image" content="${origin}/assets/images/ridge.jpg" />
  <meta property="og:image:alt" content="Snowy peaks against a deep blue sky" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" type="image/png" href="/assets/logos/logo.png" />
  <link rel="apple-touch-icon" href="/assets/logos/logo.png" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/style.css" />
  <script src="/js/main.js" defer></script>${slug === "conditions" ? '\n  <script src="/js/facilities.js" defer></script>' : ""}${script ? `\n  <script src="/js/${script}.js" defer></script>` : ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="navbar page-width">
  <a class="brand" href="/" aria-label="Alpine India Project home"><img src="/assets/logos/mark.webp" width="65" height="65" alt="" /><span>Alpine India<br />Project</span></a>
  <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="Toggle navigation" hidden><span></span><span></span><span></span></button>
  <nav id="main-nav" aria-label="Main">${links(nav)}</nav>
  <div class="header-actions">
    <a class="btn bright" href="${supportPath}"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21 3 12C-3 5 6-1 12 5 18-1 27 5 21 12Z"></path></svg>Support AIP</a>
    ${link("/community.html#join", "Get involved", "btn")}
  </div>
</div></header>
<main id="main">
${content}
</main>
<footer id="contact"><div class="page-width">
  <div class="foot"><div><strong>Alpine India Project</strong><p>Winter sports in India</p>
  ${contact()} · <a href="${site.instagram}">Instagram</a> · <a href="${site.linkedin}">LinkedIn</a> · <a href="${site.facebook}">Facebook</a></div>
  <div>${links(nav)}</div><div>${links(other)}<a href="/about.html#stories">Stories</a>${analytics.cloudflareSiteToken ? '<a href="/transparency.html#analytics">Website analytics</a>' : ""}</div></div>
  <div class="end"><span>© 2026 Alpine India Project</span>${link(supportPath, "Support AIP")}</div>
</div></footer>${metrics.script}
</body>
</html>
`;
}
