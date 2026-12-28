# Site review and plan · 28 December 2026

Started with a clean checkout. The branch starts at 4f8e43c, including the three recent dependency PRs. No AGENTS.md was present. The public site title matched the repository. The full local baseline passed, including internal links, five viewport widths, two axe scans and ten browser tests overall. External account ownership, original media permissions and inbox delivery need human confirmation.

| Finding | Plan in review order |
| --- | --- |
| One Pages document, fixed header, Inter, Indian colour accents, large poster and autoplay video. The mission was below the first screen. Three apparent filters did nothing. Story labels and fallback text were placeholders. | Keep the media and original fragments. Lead with the mission, useful paths and an optional film. Add shared responsive navigation, founder, vision, community and financial context. |
| Repeated visibility claims, vague seasonal priorities and unsupported claims about spending. No guide, course or progress pages. | Separate background, proposals and evidence. Use dated first-party sources and show unknowns. |
| No hosting runtime, WhatsApp invite or moderation endpoint. Email, social links and support already exist. | Prepare a private mail draft with manual fallback. Keep consent and contacts out of Git. Publish only reviewed summaries. |
| GitHub Issues returned no non-PR tickets across open and closed results. Two public issue forms exist. | Prepare the labelled backlog, issue forms and a dry-run board locally. Recheck before any authorised creation. |
| Root Pages publication from main, no build server. Existing npm checks, Gitleaks, Playwright, axe and Lighthouse. | Generate static HTML locally, validate freshness and all routes in existing CI. Keep branch protections, DNS, email and licence intact. |

No deployment or account changes are part of this review. See [decisions](decisions.md) and [release checks](deployment.md).
