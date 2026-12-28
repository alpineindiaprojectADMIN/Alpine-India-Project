import assert from "node:assert/strict";
import { labels, board } from "../tools/management.mjs";
import backlog from "../docs/backlog.json" with { type: "json" };
import { repository } from "../tools/public.mjs";

// Exercise both apply paths in a standalone process with no real network or token.
process.env.GH_TOKEN = "local-test";
const owner = repository.split("/")[0];
const projects = [];
const fields = [];
const installed = [{ name: labels[0].name.toUpperCase() }];
let writes = 0;
globalThis.fetch = async (url, options) => {
  const input = options.body && JSON.parse(options.body);
  if (url.startsWith("https://api.github.com/repos/" + repository + "/labels")) {
    if (!input) return Response.json(installed);
    assert(!installed.some((l) => l.name.toLowerCase() === input.name.toLowerCase()));
    installed.push(input);
    writes++;
    return Response.json(input);
  }
  assert.equal(url, "https://api.github.com/graphql");
  const send = (data) => Response.json({ data });
  const connection = (nodes) => ({ nodes, pageInfo: { hasNextPage: false } });
  if (input.query.includes("viewer"))
    return send({ viewer: { id: "owner", login: owner, projectsV2: connection(projects) } });
  if (input.query.includes("node(id")) return send({ node: { fields: connection(fields) } });
  writes++;
  if (input.query.includes("createProjectV2Field")) {
    const field = input.variables.input;
    fields.push({ name: field.name, options: field.singleSelectOptions });
    return send({ createProjectV2Field: {} });
  }
  assert(input.query.includes("createProjectV2("));
  projects.push({ title: input.variables.input.title, id: "board" });
  return send({ createProjectV2: { projectV2: projects[0] } });
};
for (const round of [1, 2]) {
  for (const mode of ["--apply-labels", "--apply-project"]) {
    process.argv = [process.execPath, "setup.mjs", mode];
    await import("../tools/setup.mjs?" + round + mode);
  }
  assert.equal(writes, labels.length - 1 + 2);
  assert.equal(installed.length, labels.length);
  assert.equal(projects.length, 1);
  assert.deepEqual(
    fields[0].options.map((o) => o.name),
    board.stages,
  );
}
for (const issue of backlog) {
  for (const key of [
    "title",
    "problem",
    "outcome",
    "beneficiaries",
    "initiative",
    "effort",
    "skills",
    "dependencies",
    "acceptance",
    "volunteer",
    "priority",
    "privacy",
  ])
    assert(issue[key]?.trim());
}
console.log("Mock project and label setup is repeatable. Backlog records have all required fields.");
