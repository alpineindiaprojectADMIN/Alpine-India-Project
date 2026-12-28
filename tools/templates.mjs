import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { templates } from "./management.mjs";
let changes = 0;
for (const [id, name, type, problem, suggestion, acceptance] of templates) {
  const file = ".github/ISSUE_TEMPLATE/" + id + ".yml";
  const value = `name: "${name}"
description: "${problem}"
labels: ["type:${type}"]
body:
  - type: markdown
    attributes:
      value: |
        Public tracking only. Send new community submissions to contactus@alpineindiaproject.com for private review first.
        Never post original submissions, personal information or consent records.
        Report security or privacy concerns via the [security policy](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/security/policy).
  - type: textarea
    id: scope
    attributes:
      label: "${problem}"
    validations:
      required: true
  - type: textarea
    id: proposal
    attributes:
      label: "${suggestion}"
    validations:
      required: true
  - type: textarea
    id: acceptance
    attributes:
      label: "Acceptance criteria"
      value: "${acceptance}"
    validations:
      required: true
  - type: checkboxes
    id: permission
    attributes:
      label: "Publication review"
      options:
        - label: "This material is cleared for public discussion and contains no private information."
          required: true
`;
  if (existsSync(file) && readFileSync(file, "utf8") === value) continue;
  changes++;
  if (process.argv.includes("--write")) writeFileSync(file, value);
}
console.log("Issue forms:", templates.length, "changes:", changes);
if (changes && process.argv.includes("--check")) process.exitCode = 1;
