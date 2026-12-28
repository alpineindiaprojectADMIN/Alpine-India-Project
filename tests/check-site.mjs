import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";
import { parse } from "parse5";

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
for (const match of readFileSync("css/style.css", "utf8").matchAll(/url\(["']?\/([^"')]+)["']?\)/g)) {
  assert(tracked.has(match[1]) && statSync(match[1]).size > 0, "Missing CSS asset");
}
for (const [path, elements] of documents) {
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
