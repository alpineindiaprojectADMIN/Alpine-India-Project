# Public roadmap

[Public roadmap](https://alpineindiaproject.com/roadmap.html) · [Structured draft backlog](backlog.json) · [Board guide](issue-management.md)

The founder’s brief supplies the starting proposals. Entries in [the export](../content/public-roadmap.json) are reviewed public summaries. The original launch is recorded in [PR 8](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/pull/8). Each of the other nine starting summaries links to its corresponding public issue. They do not represent submitted votes or contributors. Private submissions never belong in that file, including records with approval set to false.

1. Keep the directory, first-day guidance and corrections usable on a narrow screen.
2. Validate the public summaries and course calendar with people who use them. Test one complete private moderation handoff.
3. With approval, link a reviewed public GitHub issue by numeric ID and add the publication and status labels. Run `npm run roadmap` to preview changes. `npm run roadmap -- --write` updates only the approved records’ status. Inspect changes, rebuild and open a PR.
4. No linked issues means no network read. On missing labels, redirects or an unavailable issue, the sync stops before writing. If approval is withdrawn, remove the summary and links locally and prioritise a reviewed takedown. A failed sync cannot recall a published page.

The static HTML is the last reviewed snapshot. Normal Pages and browser caching apply. Browsers make no GitHub API requests. Review every weekly check and after a reported change. Reuse the existing Actions validation before considering scheduled updates. Readers express interest by private email. There are no vote counts.

## Later work

Research offline needs before an app. Consider a map only with verified, licensed coordinates, appropriate boundaries and the same accessible list. Maintain stable IDs and separate translated text from dates and URLs. Pilot Hindi with a regional reviewer and label any English fallback. For athlete profiles follow [the consent design](security.md).
