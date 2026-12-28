# Contributing to Alpine India Project

Start each change from the latest `main`. Use a separate branch even for documentation, emergency fixes and reversions. For example, to update the contact section, run these commands in a clean checkout.

```sh
git switch main
git pull --ff-only
git switch -c fix/contact-links
```

## Run the checks

Use Node.js 22.19 or newer in the 22.x line, npm and Python 3. These tools are for development only. The website still runs as static files.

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

## Submit the change

```sh
git commit -m "Update contact links"
git push -u origin HEAD
```

Open a pull request into `main`, describe the change and include screenshots for visual edits. Review the **AIP quality** result on the latest revision, address feedback and resolve discussions. If GitHub reports the branch is behind, update it from `main` and rerun QC.

The project administrator reviews the final diff and merges the PR. GitHub Pages then publishes the site. Confirm the [deployment](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/deployments) and check the affected sections on the [live site](https://alpineindiaproject.com/).
