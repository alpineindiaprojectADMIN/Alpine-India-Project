// Served only from /app/worker.js. Never take control of the website.
const base = new URL("/app/", self.location.origin);
const prefix = "aip-resort-beta-";
const version = prefix + "ac82e8ad717c771e2330";
const assets = [
  "Inter_400Regular.ttf",
  "Inter_700Bold.ttf",
  "Inter_800ExtraBold.ttf",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "index.html",
  "inter-license.txt",
  "logo.png",
  "manifest.webmanifest",
  "mobile.js?v=fbc4023f43a9e1d3",
  "notices.txt",
  "ridge.jpg"
].map(name => new URL(name, base).href);
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    if (self.registration.scope !== base.href) throw Error("Unexpected app scope");
    const cache = await caches.open(version);
    await cache.addAll(assets.map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(base.href)) return;
  const url = new URL(request.url);
  const home = request.mode === "navigate" && ["/app/", "/app/index.html"].includes(url.pathname);
  const key = home ? new URL("index.html", base).href : request.url;
  if (!assets.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    if (home) {
      try {
        const page = await fetch(request, { cache: "no-store" });
        if (page.ok) return page;
      } catch {
        // A complete cached release is available offline.
      }
    }
    return (await cache.match(key)) || fetch(request);
  })());
});
