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
const pages = [...tracked].filter((path) => path.endsWith(".html"));
assert(pages.includes("index.html"), "Missing home page");

function* attributes(node) {
  if (node.attrs) yield Object.fromEntries(node.attrs.map((a) => [a.name, a.value]));
  for (const child of node.childNodes ?? []) yield* attributes(child);
}

const documents = new Map(pages.map((path) => [path, [...attributes(parse(readFileSync(path, "utf8")))]]));
const sitemap = readFileSync("sitemap.xml", "utf8");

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
  const canonical = origin + "/" + (path === "index.html" ? "" : path);
  assert(sitemap.includes("<loc>" + canonical + "</loc>"), "Missing sitemap route " + path);
  assert(elements.some((a) => a.rel === "canonical" && a.href === canonical));
  assert(elements.some((a) => a.property === "og:url" && a.content === canonical));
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
console.log("Verified CNAME, internal links and local media in", pages.length, "page(s)");
