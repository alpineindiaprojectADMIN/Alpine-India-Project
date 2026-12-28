import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { published, repository, sync } from "./public.mjs";

const path = "content/public-roadmap.json";
const records = JSON.parse(readFileSync(path));
const issues = new Map();
for (const { issue } of published(records)) {
  if (!issue) continue;
  const url = "https://api.github.com/repos/" + repository + "/issues/" + issue;
  // No authentication. A private issue or redirect must fail closed.
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10000) });
  assert(response.ok, "Cannot verify public issue");
  const data = await response.json();
  assert(data.url === url && !data.pull_request);
  issues.set(
    issue,
    data.labels.map((l) => l.name),
  );
}
const next = sync(records, issues);
console.log(
  "Reviewed links:",
  issues.size,
  "Status changes:",
  next.filter((v, i) => v.status !== records[i].status).length,
);
if (issues.size && process.argv.includes("--write"))
  writeFileSync(path, JSON.stringify(next, null, 2) + "\n");
