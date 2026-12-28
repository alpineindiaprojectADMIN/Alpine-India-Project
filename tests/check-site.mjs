import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";
import { parse } from "parse5";

const domain = "alpineindiaproject.com";
assert.equal(readFileSync("CNAME", "utf8").trim(), domain, "Unexpected Pages domain");
const tracked = new Set(execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0"));
const origin = "https://" + domain;
const pages = [...tracked].filter(path => path.endsWith(".html"));
assert(pages.includes("index.html"), "Missing home page");

function* attributes(node) {
  if (node.attrs) yield Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
  for (const child of node.childNodes ?? []) yield* attributes(child);
}

const documents = new Map(pages.map(path => [
  path, [...attributes(parse(readFileSync(path, "utf8")))],
]));
for (const [path, elements] of documents) {
  for (const element of elements) {
    for (const attr of ["src", "href", "poster"]) {
      const value = element[attr];
      if (value === undefined) continue;
      assert(value.trim(), path + ": empty " + attr);
      const url = new URL(value, origin + "/" + path);
      assert(["https:", "mailto:", "tel:"].includes(url.protocol), "Unexpected URL: " + value);
      if (url.origin !== origin) continue;
      const file = decodeURIComponent(url.pathname.slice(1)) + (url.pathname.endsWith("/") ? "index.html" : "");
      assert(resolve(file).startsWith(process.cwd() + sep) && tracked.has(file), "Missing tracked file: " + file);
      assert(statSync(file).size > 0, "Empty asset: " + file);
      if (url.hash && file.endsWith(".html")) {
        const id = decodeURIComponent(url.hash.slice(1));
        assert(documents.get(file).some(el => el.id === id), "Missing anchor: " + value);
      }
    }
  }
}
console.log("Verified CNAME, internal links and local media in", pages.length, "page(s)");
