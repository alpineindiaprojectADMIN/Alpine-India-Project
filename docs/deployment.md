# Release checklist

The site is published by GitHub Pages from the root of main. A merge is a release. Local generation does not publish. The default workflow has no cloud login. Check [architecture](architecture.md) before touching DNS or email.

1. On a feature branch, install the lockfile, regenerate the static output and compare the generated diff with source files. Confirm the Pages exclusion list, no private data and no unapproved external destinations.
2. Run `npm run review:content`, `npm run build`, `npm run qc` and `npm run check:history`. Check identity and staged files. Preview over HTTP at the domain root. Test a phone menu, keyboard focus, cross-page fragments, a past event and an unsent idea draft.
3. Obtain content, rights and security review. Confirm that the publisher explicitly authorises a release. Use a reviewed PR with a current branch and passing AIP quality. Resolve any sensitive concerns first.
4. Only after an approved merge, check Pages status and the push audit. Test the canonical and www domains, deep links, assets, robots and sitemap. Confirm developer folders are excluded. Use [the rollback guide](development-workflow.md#release-verification-and-rollback) for a reviewed revert. Do not rewrite main.

The local static build is the production page output. GitHub’s separate Pages rendering and DNS are verified only after an authorised deployment.

## Mobile web beta

The [web beta](https://alpineindiaproject.com/app/) uses the same GitHub Pages deployment as the website. The mobile source and native builds stay excluded. Only `app/` is the public beta. The app stays out of the sitemap. [Optional mobile counts](analytics.md#mobile-beta) use a separately deployed Worker. The app service worker caches static files and handles opt-in notifications. Forecast copies are saved by the app. The separate [alerts Worker](../mobile/alerts/README.md) needs its own approved release and expiry schedule.

1. From `mobile/`, run `npm ci --ignore-scripts --no-audit`, `npm run typecheck`, `npm test`, `npm run build:pages` and `npm run test:web`. Review the generated files under `app/` and their licences. Rebuild for each beta release. The website generator does not change them.
2. Check the original app source, generated bundle and any new external connections together. The privacy scan accepts only the three reviewed Inter files at their exact names and SHA-256 checksums. Verify the source package and licence before changing these. Stage only the intended changes, then run the root release checks above.
3. Test `/app/` with the root preview server. After an approved merge, check the HTTPS address, icons, manifest, cached launch, map, Help simulation and website homepage. In a fresh browser, verify the worker controls only `/app/` and site navigation still works. Test installation and offline reopening on an iPhone and Android phone before recommending the beta for wider use. Browser automation does not cover physical devices.
4. To roll back a beta update, restore the last working export and matching sources through a reviewed PR. Confirm an online reload installs the restored worker and that favourites survive. If retiring the beta, first serve a replacement worker at the same URL that clears only caches starting with `aip-resort-beta-` and unregisters itself. Removing the files alone can leave an installed copy offline.
