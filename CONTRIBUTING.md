# Contributing to Alpine India Project

Start each change from the latest `main`. Use a separate branch even for documentation, emergency fixes and reversions. For example, to update the contact section, run these commands in a clean checkout.

```sh
git switch main
git pull --ff-only
git switch -c fix/contact-links
```

## Run the checks

Use Node.js 22.19 or newer in the 22.x line, npm, Perl and Python 3. These tools are for development only. The website still runs as static files.

```sh
npm ci --ignore-scripts
npx playwright install --only-shell chromium
```

[Preview the site](README.md#preview-locally), make your changes, then stage your intended files. The link validator and secret scanner use Git's file list, so stage new files before running QC. They inspect working copies, not just staged changes.

```sh
git add -- index.html
git diff --cached
npm run qc
```

Leave ports 4173 and 9417 free for the test server and Lighthouse. Review [what the checks cover](docs/development-workflow.md) if a check fails.

## Protect private information

Use your [GitHub no-reply email](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address) for both the Git author and committer. Copy it from your GitHub email settings and set it with `git config --local user.email` followed by the address before committing. Check `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` locally.

Stage only intended files. Review the diff for private information, including media metadata, filenames and screenshots. Use the published contact address for enquiries. Keep other contact details, account numbers, private exports and credentials out of commits, issues, PRs and logs.

Run `npm run qc` before committing. After committing and before pushing, rerun `npm run check:privacy` and run `npm run check:history` with [Gitleaks 8.30.1](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) on your PATH. The history check needs a full checkout. See the [privacy checks](docs/development-workflow.md#privacy-checks) for what to do if a scan fails.

## Submit the change

```sh
git commit -m "Update contact links"
npm run check:privacy && npm run check:history && git push -u origin HEAD
```

Open a pull request into `main`, describe the change and include screenshots for visual edits. Review the **AIP quality** result on the latest revision, address feedback and resolve discussions. If GitHub reports the branch is behind, update it from `main` and rerun QC.

The project administrator reviews the final diff and merges the PR. GitHub Pages then publishes the site. Confirm the [deployment](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/deployments) and check the affected sections on the [live site](https://alpineindiaproject.com/).
