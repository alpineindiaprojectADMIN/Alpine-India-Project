import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { once } from "node:events";

test("A cached demo can upgrade with its tab open and reopen offline", async ({ context, page, baseURL }) => {
  // Isolate the old cache-first worker from the other tests.
  let old = true;
  const server = createServer(async (req, res) => {
    if (old && req.url === "/worker.js") {
      res.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-cache" });
      return res.end(`
        self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
        self.addEventListener("fetch", e => {
          if (new URL(e.request.url).pathname === "/") {
            e.respondWith(new Response("Old trip preview", {headers: {"Content-Type":"text/html"}}));
          }
        });`);
    }
    if (old) return res.writeHead(200, { "Content-Type": "text/html" }).end("First visit");
    const response = await fetch(baseURL + req.url);
    res.writeHead(response.status, {
      "Content-Type": response.headers.get("content-type") || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(Buffer.from(await response.arrayBuffer()));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  try {
    await page.goto(origin);
    await page.evaluate(async () => {
      await navigator.serviceWorker.register("/worker.js");
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect(page.getByText("Old trip preview")).toBeVisible();
    old = false;
    const fresh = await context.newPage();
    await fresh.goto(origin + "/resorts.html");
    await expect(fresh.getByRole("tab", { name: "Resorts" })).toBeVisible();
    await expect(async () => {
      await page.reload();
      await expect(page.getByRole("tab", { name: "Forecast" })).toBeVisible({ timeout: 750 });
    }).toPass({ timeout: 8000 });
    await context.setOffline(true);
    await fresh.reload();
    await expect(fresh.getByRole("button", { name: "Load Gulmarg forecast" })).toBeDisabled();
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
