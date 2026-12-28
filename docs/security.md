# Security boundaries

[Incident route](../SECURITY.md) · [Maintainer controls](development-workflow.md)

Public content passes through a local build and human review. A contributor can modify templates, scripts and workflows, so inspect diffs before running them. Use disposable runners with read-only contents. Never provide credentials to unreviewed code. No repository or production credentials belong in browser assets, issue fields, test output, Pages or local examples. Never run live setup in the QC pipeline.

The roadmap allowlist is a data minimisation control. Public titles and progress are edited manually. The synchroniser contacts only the original public repository anonymously by numeric issue ID. It imports a recognised status only after the publication check. Output is escaped. Review editorial fields for identifying details that text patterns cannot detect. Excluded files and commit history are still visible on GitHub.

## Future athlete profiles

Defer implementation until an accountable data steward, retention rules and withdrawal process exist. Start with adults only. Verify the subject privately and obtain explicit, granular opt-in for name or alias, sport, optional region, image rights and chosen achievements. Offer private preview and confirmation before publishing. Keep contact, consent evidence and identity verification in a restricted system outside Git. No live locations or private messages. Use mediated contact, reporting, corrections, periodic reconfirmation and prompt takedown. Test erasure and cache handling with synthetic records first. Minors would require separate safeguarding and legal review.
