import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";
import { parse } from "parse5";
import { analytics } from "../content/analytics.mjs";
import { pageMetrics } from "../tools/analytics.mjs";

const domain = "alpineindiaproject.com";
assert.equal(readFileSync("CNAME", "utf8").trim(), domain, "Unexpected Pages domain");
const tracked = new Set(execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0"));
const origin = "https://" + domain;
// The app is installed under a separate scope. It stays out of search and the website analytics beacon.
const beta = "app/index.html";
assert(tracked.has(beta));
const pages = [...tracked].filter((path) => path.endsWith(".html") && path !== beta);
assert(pages.includes("index.html"), "Missing home page");

function* attributes(node) {
  if (node.attrs) yield Object.fromEntries(node.attrs.map((a) => [a.name, a.value]));
  for (const child of node.childNodes ?? []) yield* attributes(child);
}

const shell = [...attributes(parse(readFileSync(beta, "utf8")))];
assert(shell.some(a => a.name === "robots" && a.content === "noindex"));
assert(shell.some(a => a.rel === "manifest" && a.href === "/app/manifest.webmanifest"));
assert(shell.some(a => a["http-equiv"] === "Content-Security-Policy" && a.content.includes("script-src 'self'")));
assert(shell.some(a => a.content?.includes("connect-src 'self' https://api.open-meteo.com https://aip-mobile-metrics.alpine-india-project.workers.dev/event https://aip-weather-alerts.alpine-india-project.workers.dev https://aip-snowpack.alpine-india-project.workers.dev/device https://aip-snowpack.alpine-india-project.workers.dev/advisories; form-action https://aip-snowpack.alpine-india-project.workers.dev;")));
assert.equal(shell.find(a => a["http-equiv"] === "Content-Security-Policy").content.match(/form-action/g)?.length, 1);
assert(!shell.some(a => a["data-cf-beacon"] || a.name === "google-site-verification"));
const manifest = JSON.parse(readFileSync("app/manifest.webmanifest", "utf8"));
for (const key of ["id", "scope", "start_url"]) assert.equal(manifest[key], "/app/");
assert.equal(manifest.display, "standalone");
for (const size of [192, 512]) {
  const icon = manifest.icons.find(a => a.sizes === size + "x" + size);
  assert.equal(icon.src, "/app/icon-" + size + ".png");
  const png = readFileSync(icon.src.slice(1));
  assert.equal(png.readUInt32BE(16), size);
  assert.equal(png.readUInt32BE(20), size);
}
for (const item of [...shell, ...manifest.icons]) {
  const ref = item.href || item.src;
  if (!ref) continue;
  const url = new URL(ref, origin);
  assert(url.origin === origin && url.pathname.startsWith("/app/") && tracked.has(url.pathname.slice(1)), "Unexpected app resource");
}
assert(tracked.has("app/worker.js"));
const titles = new Set();
const descriptions = new Set();
const brand = "Alpine India Project";
const canonicalURL = (file) => origin + "/" + (file === "index.html" ? "" : file);
const sitemap = readFileSync("sitemap.xml", "utf8");
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
assert.deepEqual(locations.sort(), pages.map(canonicalURL).sort(), "Expected exactly one sitemap entry per page");
assert(readFileSync("robots.txt", "utf8").split("\n").includes("Sitemap: " + origin + "/sitemap.xml"));

function checkSearchMetadata(file, document) {
  const html = document.childNodes.find((node) => node.tagName === "html");
  const head = html.childNodes.find((node) => node.tagName === "head");
  const attr = (node, key) => node.attrs?.find((a) => a.name === key)?.value;
  const text = (node) => node.childNodes.map((child) => child.value).join("").trim();
  function unique(tag, key, value) {
    const nodes = head.childNodes.filter((n) => n.tagName === tag && (!key || attr(n, key) === value));
    assert.equal(nodes.length, 1, file + " needs one " + (value || tag));
    return nodes[0];
  }
  const title = text(unique("title"));
  const description = attr(unique("meta", "name", "description"), "content")?.trim();
  assert(title && !titles.has(title), "Missing or duplicate title in " + file);
  assert(description && !descriptions.has(description), "Missing or duplicate description in " + file);
  titles.add(title);
  descriptions.add(description);
  assert.equal(attr(unique("link", "rel", "canonical"), "href"), canonicalURL(file));
  for (const [property, value] of Object.entries({ title, description, site_name: brand, url: canonicalURL(file) })) {
    assert.equal(attr(unique("meta", "property", "og:" + property), "content"), value, file + " og:" + property);
  }
  for (const node of head.childNodes) {
    if (node.tagName === "meta" && /^(robots|googlebot)$/i.test(attr(node, "name")))
      assert.doesNotMatch(attr(node, "content"), /\b(noindex|none)\b/i, "Indexing blocked in " + file);
  }
  if (file === "index.html") {
    const site = JSON.parse(text(unique("script", "type", "application/ld+json")));
    assert.equal(site["@context"], "https://schema.org");
    assert.equal(site["@type"], "WebSite");
    assert.equal(site.name, brand);
    assert.equal(site.alternateName, "AIP");
    assert.equal(site.url, canonicalURL(file));
    assert.equal(site.publisher["@type"], "Organization");
    assert.equal(site.publisher.name, brand);
    assert.equal(site.publisher.url, site.url);
    assert.equal(site.publisher.logo, origin + "/assets/logos/logo.png");
    assert(tracked.has("assets/logos/logo.png"));
  }
}

const documents = new Map(pages.map((path) => {
  const document = parse(readFileSync(path, "utf8"));
  checkSearchMetadata(path, document);
  return [path, [...attributes(document)]];
}));

// Exercise both integrations without credentials or a connection to either service.
const sample = { cloudflareSiteToken: "a".repeat(32), googleVerification: "Z".repeat(43) };
const disabled = { cloudflareSiteToken: null, googleVerification: null };
assert.equal(pageMetrics("index", disabled).script, "");
assert.equal(pageMetrics("index", disabled).verification, "");
assert(!pageMetrics("index", disabled).policy.includes("cloudflare"));
assert.equal(pageMetrics("ideas", sample).script, "");
assert.equal(pageMetrics("respect-the-mountains", sample).script, "");
assert(!pageMetrics("ideas", sample).policy.includes("cloudflare"));
assert(pageMetrics("index", sample).verification.includes("google-site-verification"));
assert.equal(pageMetrics("conditions", sample).verification, "");
const weatherMetrics = pageMetrics("conditions", sample);
assert(weatherMetrics.policy.includes("https://api.open-meteo.com"));
assert(weatherMetrics.policy.includes("https://cloudflareinsights.com/cdn-cgi/rum"));
assert(weatherMetrics.policy.includes("https://static.cloudflareinsights.com/beacon.min.js"));
const embed = [...attributes(parse(weatherMetrics.script))].find((a) => a.src);
assert.equal(embed.type, "module");
assert.equal(JSON.parse(embed["data-cf-beacon"]).token, sample.cloudflareSiteToken);
for (const field of Object.keys(sample))
  assert.throws(() => pageMetrics("index", { ...sample, [field]: '"><script>' }));
for (const match of readFileSync("css/style.css", "utf8").matchAll(/url\(["']?\/([^"')]+)["']?\)/g)) {
  assert(tracked.has(match[1]) && statSync(match[1]).size > 0, "Missing CSS asset");
}
for (const [path, elements] of documents) {
  const analyticsEnabled = Boolean(analytics.cloudflareSiteToken) && !["ideas.html", "respect-the-mountains.html"].includes(path);
  const tags = elements.filter((a) => a.name === "google-site-verification");
  const beacons = elements.filter((a) => a.src?.includes("cloudflareinsights.com"));
  const policy = elements.find((a) => a["http-equiv"] === "Content-Security-Policy").content;
  assert.equal(tags.length, path === "index.html" && analytics.googleVerification ? 1 : 0);
  if (tags.length) assert.equal(tags[0].content, analytics.googleVerification);
  assert.equal(beacons.length, Number(analyticsEnabled));
  assert.equal(policy.includes("cloudflareinsights.com"), analyticsEnabled);
  if (analyticsEnabled) {
    assert.equal(beacons[0].src, "https://static.cloudflareinsights.com/beacon.min.js");
    assert.equal(JSON.parse(beacons[0]["data-cf-beacon"]).token, analytics.cloudflareSiteToken);
    assert(elements.some((a) => a.href === "/transparency.html#analytics"));
  }
  const preview = elements.find((a) => a.property === "og:image");
  assert(
    preview?.content.startsWith(origin + "/") && tracked.has(preview.content.slice(origin.length + 1)),
  );
  const ids = elements.map((a) => a.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, "Duplicate fragment in " + path);
  for (const element of elements) {
    for (const attr of ["src", "href", "poster"]) {
      const value = element[attr];
      if (value === undefined) continue;
      assert(value.trim(), path + ": empty " + attr);
      const url = new URL(value, origin + "/" + path);
      assert(["https:", "mailto:", "tel:"].includes(url.protocol), "Unexpected URL: " + value);
      if (url.origin !== origin) continue;
      const file =
        decodeURIComponent(url.pathname.slice(1)) + (url.pathname.endsWith("/") ? "index.html" : "");
      assert(
        resolve(file).startsWith(process.cwd() + sep) && tracked.has(file),
        "Missing tracked file: " + file,
      );
      assert(statSync(file).size > 0, "Empty asset: " + file);
      if (url.hash && file.endsWith(".html")) {
        const id = decodeURIComponent(url.hash.slice(1));
        assert(
          documents.get(file).some((el) => el.id === id),
          "Missing anchor: " + value,
        );
      }
    }
  }
}
console.log("Verified CNAME, search metadata, sitemap, internal links and local media in", pages.length, "page(s)");
