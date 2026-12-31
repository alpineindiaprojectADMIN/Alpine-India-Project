// Publish only reviewed static assets. Keep the Expo workspace excluded from Jekyll.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { generateImageAsync } from "@expo/image-utils";

const files = new Map();
const read = (name) => readFileSync("dist/" + name);
const digest = (data) => createHash("sha256").update(data).digest("hex").slice(0, 16);
const html = read("index.html").toString();
const entry = html.match(/<script src="\/(_expo\/static\/js\/web\/index-[\da-f]+\.js)" defer><\/script>/);
assert(entry, "Review the Expo HTML template before publishing");
let code = read(entry[1]).toString();
// GitHub Pages skips _expo and node_modules. Flatten Metro's asset URLs for /app/.
for (const file of readdirSync("dist/assets", { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const path = (file.parentPath + "/" + file.name).replaceAll("\\", "/").slice(5);
  assert(/^(logo|ridge|(gulmarg|auli|solang)-(terrain|satellite)|Inter_(400Regular|700Bold|800ExtraBold))\.[a-f0-9]+\.(png|jpg|ttf)$/.test(file.name), "Review new mobile asset");
  const name = file.name.replace(/\.[a-f0-9]{32}\./, ".");
  assert(!files.has(name) && code.includes('"/' + path + '"'), "Unexpected asset reference");
  files.set(name, read(path));
  code = code.replaceAll('"/' + path + '"', '"/app/' + name + '"');
}
for (const area of ["gulmarg", "auli", "solang"]) {
  for (const layer of ["terrain", "satellite"]) {
    const name = area + "-" + layer + ".jpg";
    assert(files.has(name) && files.get(name).equals(readFileSync("assets/maps/" + name)), "Check " + name);
  }
}
assert.equal(files.size, 11);
files.set("mobile.js", code);
files.set("inter-license.txt", read("inter-license.txt").toString().replace(/[ \t]+$/gm, ""));
const libraries = ["expo", "expo-font", "expo-network", "expo-linear-gradient", "@expo/metro-runtime",
  "lucide-react-native", "react", "react-dom", "react-native", "react-native-svg",
  "react-native-safe-area-context", "react-native-web"];
files.set("notices.txt", libraries.map(name =>
  name + "\n" + readFileSync("node_modules/" + name + "/LICENSE", "utf8").trim()
).join("\n\n") + "\n");

for (const size of [180, 192, 512]) {
  const { source } = await generateImageAsync({ projectRoot: process.cwd() }, {
    src: "assets/logo.png", resizeMode: "contain", width: size, height: size,
    backgroundColor: "#faf8f1", removeTransparency: true
  });
  files.set("icon-" + size + ".png", source);
}
files.set("manifest.webmanifest", JSON.stringify({
  name: "Alpine India Project · Resort preview",
  short_name: "AIP Mobile",
  id: "/app/", start_url: "/app/", scope: "/app/",
  display: "standalone", theme_color: "#105343", background_color: "#F6F6F0",
  icons: [192, 512].map(size => ({
    src: "/app/icon-" + size + ".png", sizes: size + "x" + size, type: "image/png"
  }))
}, null, 2) + "\n");

const bundle = "mobile.js?v=" + digest(code);
files.set("index.html", html
  .replace(/<meta httpEquiv="X-UA-Compatible"[^>]*>/, `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://api.open-meteo.com https://aip-mobile-metrics.alpine-india-project.workers.dev/event https://aip-weather-alerts.alpine-india-project.workers.dev https://aip-snowpack.alpine-india-project.workers.dev/device https://aip-snowpack.alpine-india-project.workers.dev/advisories; form-action https://aip-snowpack.alpine-india-project.workers.dev; object-src 'none'; base-uri 'none'">
    <meta name="referrer" content="strict-origin">
    <meta name="description" content="Try the AIP resort preview for Gulmarg, Auli and Solang Valley. Compare forecasts, save favourites and explore offline community maps. Help is simulated.">`)
  .replace('href="/manifest.webmanifest"', 'href="/app/manifest.webmanifest"')
  .replace('href="/icon.png"', 'href="/app/icon-180.png"')
  .replace('/' + entry[1], "/app/" + bundle)
  .replace(/ +\n/g, "\n"));
const manifest = [...files.keys()].sort().map(name => name === "mobile.js" ? bundle : name);
const worker = readFileSync("scripts/pages-worker.js", "utf8");
const release = createHash("sha256").update(worker);
for (const name of [...files.keys()].sort()) release.update(name).update(files.get(name));
files.set("worker.js", worker.replace('"VERSION"', JSON.stringify(release.digest("hex").slice(0, 20)))
  .replace('["ASSETS"]', JSON.stringify(manifest, null, 2)));

mkdirSync("../app", { recursive: true });
for (const name of readdirSync("../app")) assert(files.has(name), "Unreviewed Pages file: " + name);
for (const [name, data] of files) writeFileSync("../app/" + name, data);
console.log("Prepared", files.size, "static files for /app/");
