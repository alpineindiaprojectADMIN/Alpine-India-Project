// Served only from /app/worker.js. Never take control of the website.
const base = new URL("/app/", self.location.origin);
const prefix = "aip-resort-beta-";
const version = prefix + "1c3eb30b3aaed59f13b5";
const assets = [
  "Inter_400Regular.ttf",
  "Inter_700Bold.ttf",
  "Inter_800ExtraBold.ttf",
  "auli-satellite.jpg",
  "auli-terrain.jpg",
  "gulmarg-satellite.jpg",
  "gulmarg-terrain.jpg",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "index.html",
  "inter-license.txt",
  "logo.png",
  "manifest.webmanifest",
  "mobile.js?v=71c0c9fd39fffa7a",
  "notices.txt",
  "ridge.jpg",
  "solang-satellite.jpg",
  "solang-terrain.jpg"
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

// Only the published /app/ service worker can receive weather notifications.
self.addEventListener("push", event => {
  let data;
  try { data = event.data?.json(); } catch { /* Ignore malformed messages. */ }
  if (!["gulmarg", "auli", "solang"].includes(data?.id) || typeof data.title !== "string" ||
      typeof data.body !== "string" || !Number.isFinite(data.expires)) return;
  const fresh = data.expires > Date.now();
  event.waitUntil(self.registration.showNotification(fresh ? data.title.slice(0, 80) : "AIP weather", {
    body: fresh ? data.body.slice(0, 260) : "Forecast expired. Open AIP for an update.",
    icon: "/app/icon-192.png", tag: "aip-weather", data: data.id,
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const id = event.notification.data;
  if (["gulmarg", "auli", "solang"].includes(id))
    event.waitUntil(self.clients.openWindow("/app/#weather=" + id));
});
