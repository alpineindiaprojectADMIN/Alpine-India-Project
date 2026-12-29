// Only run on the isolated mobile export. Never install a worker on the AIP website.
import { createHash } from "node:crypto";
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const output = (name, data) => writeFileSync("dist/" + name, data);
copyFileSync("node_modules/@expo-google-fonts/inter/LICENSE_FONT", "dist/inter-license.txt");
copyFileSync("assets/logo.png", "dist/icon.png");
output(
  "manifest.webmanifest",
  JSON.stringify({
    name: "Alpine India Project Demo",
    short_name: "AIP Demo",
    display: "standalone",
    theme_color: "#105343",
    background_color: "#F6F6F0",
    start_url: "/",
    scope: "/",
    icons: [{ src: "/icon.png", sizes: "2000x2000", type: "image/png" }],
  }),
);
const html = readFileSync("dist/index.html", "utf8");
output(
  "index.html",
  html.replace(
    "</head>",
    `
    <meta name="theme-color" content="#105343">
    <meta name="robots" content="noindex">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icon.png">
    <meta name="aip-preview" content="offline">
  </head>`,
  ),
);

const urls = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== "worker.js")
  .map((entry) => (entry.parentPath + "/" + entry.name).replaceAll("\\", "/").slice(4))
  .sort();
const hash = createHash("sha256");
for (const url of urls) hash.update(url).update(readFileSync("dist" + url));
const version = "aip-mobile-" + hash.digest("hex").slice(0, 16);
output(
  "worker.js",
  `
const version = ${JSON.stringify(version)};
const urls = ${JSON.stringify(urls)};
self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(urls)));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("aip-mobile-") && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (urls.includes(path)) {
    event.respondWith(caches.open(version).then(cache => cache.match(path)).then(hit => hit || fetch(event.request)));
  }
});
`,
);
console.log("Offline preview:", urls.length, "files");
