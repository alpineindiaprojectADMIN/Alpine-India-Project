# Managing AIP work on GitHub

Use one owner project named **Alpine India Project · Community work**. Keep the private intake in email. Only cleared summaries enter GitHub. GitHub Issues track accepted work and Actions checks changes. [Discussions](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/discussions) is enabled for public topics. Never post private intake there. Keep Jira records intact.

## Board

Group a board view by **AIP stage**. The workflow begins in Inbox, then Community Ideas and Under Review. Accepted proposals move to Backlog and Ready to Start once scope, review and dependencies are clear. Work passes through In Progress and Awaiting Review. Use Blocked with a stated dependency, Completed after verification and Archived for retired items. Retain the default GitHub Status field.

The public labels are separate. Suggested, Exploring, Planned, In Progress, Delivered and Not Planned describe reviewed progress. Blocked work and internal discussions have no automatic public equivalent. Apply `publishable` and exactly one `roadmap:` label only after review. See [sync and fallback](roadmap.md).

## Local first

[Configuration](../tools/management.mjs) defines the exact taxonomy. Choose one type, one or more areas, a priority, effort and appropriate volunteering or verification tags. Critical means immediate harm or exposure. Use the private security route for sensitive incidents. Reserve good-first-issue for clear, bounded tasks.

```sh
npm run setup:community -- --dry-run
npm run templates -- --dry-run
npm run templates -- --write
npm run templates -- --check
node tests/management.mjs
```

Template writes affect local YAML only. Edit the definitions before regeneration. Existing security reporting links stay in config.yml. Public forms cannot enforce moderation, so use them only for already cleared material. The site links to email for new ideas. Check the [30 proposal records](backlog.json) against all GitHub issues, including closed items, before opening anything. Search synonyms, compare outcomes and record duplicates on the existing ticket only with approval. The original 30 drafts are now tracked as issues 9 through 38. Do not recreate them. New work on existing site features is scoped as follow-up improvements.

## Only after separate approval

Review the script on a trusted checkout. Use a temporary scoped GH_TOKEN from a credential manager in a separate process for each operation. Never run it on fork code. The labels operation needs issue-label write access. The project operation needs owner project access. Verify the target account, existing projects and costs first.

- `npm run setup:community -- --apply-labels` compares all labels case-insensitively and creates missing names only.
- `npm run setup:community -- --apply-project` checks the authenticated owner, creates the project if missing and adds a single-select field if needed. A conflicting board, field or truncated result requires review. Existing options are never silently replaced.
- In GitHub, check access, associate the repository, create a Board view grouped by AIP stage and save useful filters. These UI and permission steps are intentionally separate. The script does not publish issues, change visibility, add members or migrate Jira.

The 43 configured labels and three milestones already exist. Check current permissions and existing project fields before any further live setup. See [GitHub Projects API](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects).
