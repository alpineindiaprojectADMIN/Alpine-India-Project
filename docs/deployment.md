# Release checklist

The site is published by GitHub Pages from the root of main. A merge is a release. Local generation does not publish. The default workflow has no cloud login. Check [architecture](architecture.md) before touching DNS or email.

1. On a feature branch, install the lockfile, regenerate the static output and compare the generated diff with source files. Confirm the Pages exclusion list, no private data and no unapproved external destinations.
2. Run `npm run review:content`, `npm run build`, `npm run qc` and `npm run check:history`. Check identity and staged files. Preview over HTTP at the domain root. Test a phone menu, keyboard focus, cross-page fragments, a past event and an unsent idea draft.
3. Obtain content, rights and security review. Confirm that the publisher explicitly authorises a release. Use a reviewed PR with a current branch and passing AIP quality. Resolve any sensitive concerns first.
4. Only after an approved merge, check Pages status and the push audit. Test the canonical and www domains, deep links, assets, robots and sitemap. Confirm developer folders are excluded. Use [the rollback guide](development-workflow.md#release-verification-and-rollback) for a reviewed revert. Do not rewrite main.

The local static build is the production page output. GitHub’s separate Pages rendering and DNS are verified only after an authorised deployment.
