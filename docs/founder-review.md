# Alpine India Project · Founder review

**28 December 2026 · Local preview**
Branch `feature/community-guide` starts at `4f8e43c` after the merged Stylelint update. The production website and GitHub configuration are unchanged. The branch is ready for editorial review. Publication requires a separate decision.

## What a visitor can do

| Starting point | What changed |
| --- | --- |
| [Home](../index.html) | Read the mission immediately, choose one of six starting points, watch the original film on demand and see selected places, notices and proposals. |
| [Explore](../explore.html) | Search 13 entries in six states and union territories. Filter by sport, facilities, region and type. Distinguish past training, proposals and documented lift facilities. Report a correction by email. |
| [Learn](../learn.html) and [training](../training.html) | Plan a first ski or snowboard lesson, compare equipment and levels, read risk guidance and check four institutes. |
| [Opportunities](../opportunities.html) | Compare four dated IISM course notices. The browser marks past, current and upcoming dates in India time. Expired items stay identifiable in the calendar. |
| [About](../about.html), [vision](../vision.html), [progress](../progress.html) and [transparency](../transparency.html) | Read the founder’s account and eight proposed directions. See what has begun, how decisions work, why mountain stewardship matters and which paid activities are only possibilities. |
| [Community](../community.html), [ideas](../ideas.html) and [roadmap](../roadmap.html) | Find volunteer roles, prepare a private suggestion without GitHub, and search ten founder-brief proposals and updates. |

Use the [local HTTP preview](../README.md#preview-locally) for working navigation. The site expects the root of the domain. Existing media, logo, Inter, social channels, contact address, licence, domain, npm lockfile, branch controls and hosting remain. The new poster is a still from the existing film. No third-party photos were introduced.

## Evidence and limitations

The [source register](research-sources.md) and [guide data](../content/guide.mjs) distinguish information checked against 28 references from facts that require local confirmation. IISM and Jawahar published programmes, ABVIMAS course pages and NIM guidance support the training information. Cross-check any batch again before travel. Conflicting Kargil fees are withheld. Current operations, admission availability, road access, permits and local safety coverage remain unconfirmed unless explicitly stated.

A past report of training in Tawang does not establish operating facilities. Chemchey and Thulus Pursa are proposals. No unverified race, sponsorship, partnership, legal status or financial total has been announced. Founder background and early conversations come from the supplied brief. No additional dates are inferred.

## Participation and project management

Email drafts remain in the browser until the visitor copies them or opens a mail app. The visitor sends the message. No receipt is displayed. An assigned moderator should review consent and remove identifying data, compare duplicates privately and seek human approval for a separate summary. Original submissions never enter Git. There is no custom server, automated rate limiter, public voting or direct email delivery. See [moderation](community-management.md).

The proposed GitHub workflow uses 12 issue forms, 43 labels and a 10-stage project field. The public roadmap uses six simpler statuses. No existing non-PR issues surfaced in the initial check. The [30 drafts](backlog.json) span learning, access, research, technology, safety, environment, athletes, storytelling and governance. Review overlap again before opening tickets. In particular, scope the directory, packing guide and calendar proposals as follow-up improvements.

The [setup guide](issue-management.md) covers local dry runs, human permissions and board configuration. The optional public issue importer can update a reviewed status only. No issues are linked initially. The staged proposals are editorial examples from the brief, pending founder review. No GitHub issues, remote labels, boards, collaborators or Jira records were changed.

## Verification

- Installed the existing npm lockfile and generated 12 static pages, sitemap and robots. No package or lockfile additions. The project has no TypeScript configuration or separate type-check target.
- HTML validation, Stylelint, ESLint, generated-file comparison, internal links, media, duplicate anchors, source presence, date ranges, privacy cases, media metadata, Secretlint and Gitleaks passed. A scanner cannot guarantee absence of all personal information.
- 31 tests passed in local Chromium. Checks included widths from 320 to 1440 px, axe A/AA scans, keyboard menu, script-disabled access, reduced motion, filters, draft validation, copy success and failure, long inputs, date rollover, and rejection of unapproved data. Local Lighthouse mobile performance was 99/100 with external fonts blocked. Real phones, Safari, assistive technology and network conditions still require field review.
- Eight screenshots were captured locally. A separate preview containing only public files served all routes. Developer files were absent from that copy. GitHub Pages rendering, actual email receipt and live GitHub writes were not tested.
- Source and social link probes found direct access problems for Himachal Tourism, the Tawang radio bulletin and LinkedIn. Check these manually. The old admission link was replaced with a working official page. After the initial support link checks returned 404, the owner confirmed the [lowercase profile URL](transparency.md#support-button) in their browser and requested activation.
- Template regeneration produced no second-run changes. Mock GitHub responses confirmed repeatable setup. There are no live linked issues to synchronise. Seasonal reminders run locally or during QC, without a scheduled service.

## Decisions before release

1. Review the first-person story, project status and proposed roadmap wording. Confirm media permissions. Ask qualified local reviewers to check mountain guidance and time-sensitive claims.
2. Confirm inbox delivery and name a moderator. Decide whether to publish an approved WhatsApp invitation. Verify the support account independently. Both settings live in [site configuration](../content/site.mjs).
3. Agree the GitHub workflow and access boundaries before any remote setup. Decide separately whether to publish a PR and deploy. Administrator merge publishes the site.
4. Prioritise one moderated correction, a course refresh and official competition sources. Later consider mapping, regional-language review, offline access and consent-based profiles. See [future roadmap](roadmap.md) and [privacy design](security.md).

No paid services or new recurring subscriptions were activated. Existing domain, hosting, email and runner usage remain subject to current plans. Extra checks use CI time. Any future submission endpoint or third-party service needs a cost and privacy review. Retain the existing [mail migration reminder](architecture.md#email-delivery).
