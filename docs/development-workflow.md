# Reviewing a website change

[Contributor guide](../CONTRIBUTING.md) · [Production architecture](architecture.md)

```mermaid
flowchart TD
    branch["Create a branch from main"] --> local["Edit and run npm run qc"]
    local --> pr["Open or update a pull request"]
    pr --> checks{"AIP quality passes on current code?"}
    checks -->|No| local
    checks -->|Yes| review{"Admin reviews the final changes"}
    review -->|Changes requested| local
    review -->|Ready and discussions resolved| merge["Admin merges the PR into main"]
    merge --> deploy["Check GitHub Pages and the live site"]
```

## What the check covers

The [workflow](../.github/workflows/quality-checks.yml) runs on pull requests targeting `main`. It also runs on pushes to the initial setup branch so GitHub can discover the check before the first merge.

| Local command | Fails when |
| --- | --- |
| `npm run lint` | HTML, CSS or JavaScript violates the configured validation rules. |
| `npm run check:site` | The Pages domain differs from `alpineindiaproject.com`, a linked local file is empty or missing from Git, or an internal HTML anchor is missing. |
| `npm run check:secrets` | Secretlint recognises credential patterns in tracked files. This does not scan Git history or detect every kind of secret. |
| `npm test` | The local server fails to start, Chromium detects tested layout or navigation failures, axe reports a tested WCAG violation, or Lighthouse mobile performance is below 70/100. |

Browser tests exercise widths of 320, 390, 780, 781 and 1440 pixels. They use a local preview without Google Fonts to reduce third-party variability. Manually check typography with the live fonts, video playback, external destinations, visual changes and the meaning of the content. Automated checks cannot certify accessibility or guarantee a correct deployment.

## GitHub enforcement

The JSON files below are configuration templates. **Committing them does not turn on protection.** Check [repository rules](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/rules) for the live policy.

After a successful Actions run, a repository administrator can create the two active branch rulesets in [Settings → Rules → Rulesets](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/settings/rules). Both target only `main`. Use **New ruleset → Import a ruleset** with the downloaded JSON or configure the equivalent settings.

1. [AIP main quality](../.github/rulesets/main-quality.json) requires a PR, resolved discussions, an up-to-date branch and **AIP quality** from GitHub Actions. It blocks deletion and force pushes. Keep its bypass list empty.
2. [AIP admin merges](../.github/rulesets/main-merge.json) restricts updates. Its sole bypass is the repository administrator role, **For pull requests only**. This permits administrators to merge while keeping the separate quality rules in force.

[CODEOWNERS](../.github/CODEOWNERS) requests the project owner's review after it reaches `main`. The configuration uses the administrator's merge as the decision point. It requires zero additional approvals because an author cannot approve their own PR. If a second trusted reviewer joins, consider requiring one independent approval and dismissing stale approvals on new commits.

Before merging, inspect changes to workflows, tests, package scripts and thresholds. A contributor can propose edits that weaken the checks. Restrict administrator access to trusted maintainers who need to manage these settings.

## Verify enforcement

Check both rulesets are **Active** and apply to `main`. On a disposable branch, change an internal link to a nonexistent anchor and open a PR. Confirm that **AIP quality** fails and GitHub blocks merging, including for an administrator. Restore the link, push again and confirm the check passes. Verify a non-admin still cannot merge. Close the test PR without merging.

When changing the required job name, run the new check successfully first and update the required status in GitHub before retiring the old name. See [GitHub ruleset documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).
