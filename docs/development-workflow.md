# Maintainer guide

[Contributing](../CONTRIBUTING.md) · [Architecture](architecture.md) · [Security policy](../SECURITY.md)

## Access and review

Direct new contributors to the [fork workflow](../CONTRIBUTING.md#set-up-a-fork). Public contributors can file issues, submit changes and participate in reviews without repository write access. Reserve collaborator access for trusted maintainers who need it. A collaborator with write access can change workflows on a branch, so protecting `main` alone does not isolate repository secrets.

1. **Inspect the diff before approving a run.** For an external fork, check workflows, package scripts, dependencies, tests and configuration before allowing GitHub Actions to execute them. Use GitHub-hosted runners. Keep credentials out of the review environment.
2. **Review the proposed change.** Check the problem, scope and evidence. Confirm the use of media is authorised, verify any external destinations and look for private information in screenshots and commits. Review changes to the domain, donation links and security checks especially closely.
3. **Check the latest revision.** Resolve review threads and confirm **AIP quality** passed against the current `main`. Recheck the diff after new commits. A green check covers only what the workflow actually tested.
4. **Merge as an administrator.** Prefer a squash merge with a clear summary for a single change. Enable **Keep my email addresses private** in [GitHub email settings](https://github.com/settings/emails). Check the author and any co-author lines in the merge preview. Preserve attribution using the contributors’ GitHub no-reply addresses. Local Git settings do not control web merges.
5. **Verify the release.** Check the [Pages deployment](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/deployments) and the push audit for the merge commit. The final commit’s author and message are created at merge time, after the PR checks.

## Quality checks

The [Actions workflow](../.github/workflows/quality-checks.yml) runs on every push and on pull requests targeting `main`. The required PR job is **AIP quality**. **AIP push audit** also runs on branch pushes. A passing push audit alone cannot satisfy the PR requirement.

| Command | Coverage |
| --- | --- |
| `npm run check:history` | Gitleaks scans reachable Git patches and commit messages. Requires a full clone. |
| `npm run check:privacy` | Checks tracked files, media metadata, new commit identities and intermediate file versions for sensitive information. |
| `npm run check:secrets` | Secretlint scans tracked files for recognised credentials. |
| `npm run lint` | Validates all root HTML, CSS, JavaScript, data modules and tooling. |
| `npm run check:site` | Checks generated output, domain, links, anchors, assets, templates, mock board setup and seasonal reminders. |
| `npm test` | Runs Chromium layout and navigation tests, axe accessibility checks, reduced-motion checks and a Lighthouse mobile performance threshold of 70/100. |

`npm run qc` runs the checks above except Gitleaks, which runs separately. The browser tests use widths of 320, 390, 768, 780, 781, 1024 and 1440 pixels. They block external fonts to reduce variability. Check live typography, multimedia, keyboard use and third-party links manually.

The [privacy rules](../tests/privacy.mjs) scan every tracked file. For identities, messages and intermediate file versions, they check the commits that the contributor adds to the base branch. The local comparison uses `upstream/main` when available, then `origin/main`. Fetch the latest base before testing. Gitleaks separately scans the entire reachable history.

A pull request must use no-reply identities for all new commits. On a completed push to `main`, the audit compares the merge against the previous tip. If GitHub reused an existing author address during a web merge, the audit warns the maintainer to review email settings. A newly exposed address still fails the check. Commit messages and co-author lines are always checked in the new range. For a suspected leak, follow the [security policy](../SECURITY.md).

## Dependency updates

[Dependabot](../.github/dependabot.yml) checks npm packages and GitHub Actions weekly. Review Stylelint and its recommended configuration together because the configuration requires a compatible linter version. Review release notes and lockfile changes before merging. Keep third-party actions pinned to full commit hashes. Use the same review and testing process for automated pull requests.

## Branch protection

Check [live repository rules](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/rules) when changing permissions. The versioned JSON files are recovery templates. Edits to those files alone do not update GitHub.

| Ruleset | Purpose |
| --- | --- |
| [AIP main quality](../.github/rulesets/main-quality.json) | Requires a PR, resolved conversations, a current branch and the GitHub Actions check. Blocks force pushes and deletion. No bypass. |
| [AIP admin merges](../.github/rulesets/main-merge.json) | Restricts updates to administrators through pull requests only. The quality rules still apply. |

[CODEOWNERS](../.github/CODEOWNERS) requests the owner’s review. The project currently relies on an administrator’s merge decision and requires zero additional approvals. An administrator can merge their own passing PR. If an independent review becomes necessary, add a second trusted reviewer before requiring one approval.

When renaming a required job, run the new name successfully and update the [rulesets](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/settings/rules) before removing the previous name.

## Release verification and rollback

After deployment, open the [production homepage](https://alpineindiaproject.com/) and its [www alias](https://www.alpineindiaproject.com/). Confirm HTTPS, the canonical hostname, the changed content, navigation and media on desktop and mobile.

| Symptom | First check |
| --- | --- |
| PR checks are waiting | Look for a pending fork approval, an outdated branch or a required job name that differs from the workflow. |
| The site shows older content | Compare the latest successful Pages deployment with `main` and inspect the [Actions log](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/actions). |
| An asset is missing | Confirm the path, letter case and filename in Git match the HTML. |
| A domain or mailbox stops working | Compare the affected service with the [DNS and email configuration](architecture.md). |

For a faulty squash merge, start a branch from the latest `main`, run `git revert COMMIT_SHA` with the affected commit ID, and submit the revert through the same PR process. For a merge commit, verify the parent to keep before reverting. Check the new deployment. Reverting Git changes does not undo changes in GoDaddy or AWS.
