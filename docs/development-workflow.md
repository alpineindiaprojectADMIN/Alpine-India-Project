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

The [workflow](../.github/workflows/quality-checks.yml) runs as **AIP quality** on pull requests targeting `main` and as **AIP push audit** on pushes. Both use the same checks. Only the pull request job satisfies the required status on `main`.

| Local command | Fails when |
| --- | --- |
| `npm run lint` | HTML, CSS or JavaScript violates the configured validation rules. |
| `npm run check:site` | The Pages domain differs from `alpineindiaproject.com`, a linked local file is empty or missing from Git, or an internal HTML anchor is missing. |
| `npm run check:secrets` | Secretlint recognises a credential pattern in a tracked file. |
| `npm run check:privacy` | A privacy rule flags a tracked file, a new commit identity or message, or a file added or modified in a new commit. |
| `npm run check:history` | Gitleaks detects a likely credential in reachable Git patches or commit messages. CI runs this separately from local `npm run qc`. |
| `npm test` | The local server fails to start, Chromium detects tested layout or navigation failures, axe reports a tested WCAG violation, or Lighthouse mobile performance is below 70/100. |

Browser tests exercise widths of 320, 390, 780, 781 and 1440 pixels. They use a local preview without Google Fonts to reduce third-party variability. Manually check typography with the live fonts, video playback, external destinations, visual changes and the meaning of the content. Automated checks cannot certify accessibility or guarantee a correct deployment.

## Privacy checks

GitHub push protection checks supported credential types before accepting a push. A CI scan runs after GitHub receives the commits. Review the staged diff locally to avoid publishing sensitive data in the first place.

The [privacy rules](../tests/privacy.mjs) check for private configuration and database files, email addresses outside the public contact and GitHub no-reply addresses, account numbers, international phone patterns, local home directories, credential-bearing URLs and selected media metadata such as GPS and creator fields. The initial Git history is the baseline for commit identity and historical file privacy checks. The current tracked files and full Gitleaks scan have no historical cutoff.

If a check fails, inspect the affected files and commits privately. Never paste a matched value into a pull request. If a credential reached GitHub, revoke or rotate it immediately and notify the maintainer privately. Deleting a file in a later commit leaves earlier versions accessible. Coordinate any [history cleanup](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) with the owner.

These checks recognise patterns. Review images, video, documents and free-form text for personal data before publishing. Avoid adding broad exclusions to make a check pass.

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
