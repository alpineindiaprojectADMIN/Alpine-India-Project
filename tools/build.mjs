import { readFileSync, writeFileSync } from "node:fs";
import { page, path, origin } from "./layout.mjs";
import { foundation } from "./foundation.mjs";
import { directories } from "./directories.mjs";
import { community } from "./community.mjs";
import { mountain } from "./mountain.mjs";
import { stewardship } from "./stewardship.mjs";
import { iism } from "./iism.mjs";

const pages = { ...foundation, ...community, ...directories, ...mountain, ...stewardship, ...iism };
function output(file, value) {
  if (process.argv.includes("--check")) {
    if (readFileSync(file, "utf8") !== value) throw new Error(file + " is stale. Run npm run build.");
  } else writeFileSync(file, value);
}
for (const [slug, args] of Object.entries(pages)) output(slug + ".html", page(slug, ...args));
output(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(pages)
  .map((slug) => `  <url><loc>${origin}${path(slug)}</loc></url>`)
  .join("\n")}
</urlset>
`,
);
output(
  "robots.txt",
  `User-agent: *
Allow: /
Sitemap: ${origin}/sitemap.xml
`,
);
console.log(
  Object.keys(pages).length,
  "static pages",
  process.argv.includes("--check") ? "verified" : "built",
);
