import assert from "node:assert/strict";
import { board, labels } from "./management.mjs";
import { repository } from "./public.mjs";
import backlog from "../docs/backlog.json" with { type: "json" };

const unique = (values) => new Set(values.map((s) => s.toLowerCase().trim())).size === values.length;
assert(unique(labels.map((l) => l.name)) && unique(backlog.map((i) => i.title)));
assert(backlog.every((entry) => Object.values(entry).every(Boolean)));
const mode = process.argv[2] || "--dry-run";
assert(process.argv.length <= 3 && ["--dry-run", "--apply-labels", "--apply-project"].includes(mode));
if (mode === "--dry-run") {
  console.log(
    board,
    labels.map((l) => l.name),
    backlog.length,
    "local proposals. This tool never creates issues.",
  );
  process.exit(0);
}

const token = process.env.GH_TOKEN;
assert(token, "Supply a scoped credential outside Git. Run only with owner approval.");
async function request(path, body) {
  const response = await fetch("https://api.github.com/" + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  assert(response.ok, "GitHub returned " + response.status + " (check permissions before retrying)");
  return response.json();
}
async function graph(query, variables) {
  const data = await request("graphql", { query, variables });
  assert(
    !data.errors && data.data,
    "GitHub Projects request failed. Verify permissions and configuration.",
  );
  return data.data;
}
async function configureProject() {
  // This project belongs to a user account. Never adopt another owner's board.
  const owner = repository.split("/")[0];
  const { viewer } = await graph(
    `query {viewer {id login projectsV2(first:100) {
    pageInfo {hasNextPage} nodes {id title closed}
  }}}`,
    {},
  );
  assert(viewer.login.toLowerCase() === owner.toLowerCase() && !viewer.projectsV2.pageInfo.hasNextPage);
  const matches = viewer.projectsV2.nodes.filter(
    (p) => p.title.toLowerCase() === board.title.toLowerCase(),
  );
  assert(matches.length <= 1 && !matches[0]?.closed, "Review existing projects first");
  let project = matches[0];
  if (!project) {
    const result = await graph(
      `mutation($input:CreateProjectV2Input!){
      createProjectV2(input:$input){projectV2{id}}}`,
      { input: { ownerId: viewer.id, title: board.title } },
    );
    project = result.createProjectV2.projectV2;
  }
  const { node } = await graph(
    `query($id:ID!){node(id:$id){... on ProjectV2{
    fields(first:100){pageInfo{hasNextPage} nodes{
      ... on ProjectV2FieldCommon{name}
      ... on ProjectV2SingleSelectField{options{name}}
    }}
  }}}`,
    { id: project.id },
  );
  assert(!node.fields.pageInfo.hasNextPage);
  const existing = node.fields.nodes.find((f) => f.name.toLowerCase() === board.field.toLowerCase());
  if (existing)
    return assert.deepEqual(
      existing.options?.map((v) => v.name),
      board.stages,
      "Review existing field. Nothing overwritten.",
    );
  await graph(
    `mutation($input:CreateProjectV2FieldInput!){
    createProjectV2Field(input:$input){clientMutationId}}`,
    {
      input: {
        projectId: project.id,
        name: board.field,
        dataType: "SINGLE_SELECT",
        singleSelectOptions: board.stages.map((name) => ({ name, color: "GREEN", description: name })),
      },
    },
  );
}
if (mode === "--apply-labels") {
  const path = "repos/" + repository + "/labels";
  const names = new Set();
  for (let page = 1; ; page++) {
    const current = await request(path + "?per_page=100&page=" + page);
    current.forEach((label) => names.add(label.name.toLowerCase()));
    if (current.length < 100) break;
  }
  for (const label of labels) if (!names.has(label.name.toLowerCase())) await request(path, label);
} else await configureProject();
