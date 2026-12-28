# Contributing to Alpine India Project

We welcome fixes, accessibility improvements, documentation, tests and corrections to the website. You can contribute through a fork without access to the project’s hosting, domain or email accounts.

## Choose how to contribute

- **Found a bug?** [Report it](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/new/choose) with steps to reproduce it and what you expected.
- **Suggesting content or a feature?** Explain who would benefit and link to a public source for factual corrections. Discuss larger changes before building them.
- **Found a security or privacy concern?** Use the [private reporting process](SECURITY.md). Keep sensitive details out of public issues and pull requests.

For a new community idea, email contactus@alpineindiaproject.com for private review first. Keep original submissions and contact details outside GitHub. See [volunteer onboarding](docs/volunteer-onboarding.md).

Please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Set up a fork

1. [Fork the repository](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/fork) into your GitHub account.
2. Replace `YOUR-USERNAME` below with your GitHub username. Clone the full history so the security checks can inspect it.
3. Set your repository-local Git email to the no-reply address shown in [GitHub email settings](https://github.com/settings/emails). Replace the quoted placeholder before running the command.

```sh
git clone https://github.com/YOUR-USERNAME/Alpine-India-Project.git
cd Alpine-India-Project
git remote add upstream https://github.com/alpineindiaprojectADMIN/Alpine-India-Project.git
git config --local user.email "YOUR-GITHUB-NOREPLY-ADDRESS"
git fetch upstream
git switch --no-track -c fix/mobile-navigation upstream/main
```

Choose a short branch name that describes your change. Use `origin` for your fork and `upstream` for the project repository. Check your identity locally with `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` before committing.

## Preview and test

[Preview the website](README.md#preview-locally) with Python 3. To run the full checks, use macOS, Linux or Windows with WSL. Install Git, Bash, Perl, Python 3, Node.js 22.22.2 or later in the 22.x series, npm and [Gitleaks 8.30.1](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1).

```sh
npm ci --ignore-scripts
npx --no-install playwright install --only-shell chromium
```

On Linux, add `--with-deps` to the Playwright command if browser libraries are missing. The tests use local ports 4173 and 9417. GitHub runs the same checks on the pull request.

Edit programme data in [guide records](content/guide.mjs), public summaries in [the reviewed export](content/public-roadmap.json) and page copy in [templates](tools). Read the [content review guide](docs/content-verification.md). Run `npm run build` to regenerate static pages, robots and sitemap. Never edit generated HTML alone. For form templates, update [management definitions](tools/management.mjs) and run `npm run templates -- --write`.

Stage the files you changed. The following example assumes a change to the mobile menu.

```sh
git add -- js/main.js
git diff --cached
npm run qc
```

The checks read the working copies of tracked files. Stage new files and review any unstaged edits too. For a visual change, inspect both a phone and a desktop layout. Test the affected links, keyboard navigation and reduced-motion behaviour. See the [check reference](docs/development-workflow.md#quality-checks) for individual commands.

## Content and media

- Verify names, dates, results and quotations against public sources. Respect how athletes and communities describe themselves.
- Submit work you have permission to publish. Identify the source, credit and applicable licence in the pull request. Obtain consent before publishing identifiable personal stories or images. Keep permission records private.
- Remove location and author metadata from exported media. Check screenshots for personal information and browser tabs. Add useful alternative text for meaningful images.
- Keep file names and letter case consistent with the paths in [index.html](index.html). Check that a replacement video still has a working poster image.

## Submit a pull request

Keep a change focused enough to review on its own. The history checks run after the commit so they can detect information that was added and then removed.

```sh
git commit -m "Keep mobile navigation in sync after resizing"
npm run check:privacy && npm run check:history && git push -u origin HEAD
```

Open a pull request from your branch to `alpineindiaprojectADMIN/Alpine-India-Project:main`. Explain the user impact, link the issue and describe the tests you ran. Mention any checks you could not run.

A maintainer may need to approve the workflow before it starts. Respond to feedback with commits on the same branch. If the base changes, run `git fetch upstream` and `git merge upstream/main` on your branch, resolve conflicts, rerun the checks and push again.

By contributing code or documentation, you agree to make your contribution available under the project’s [MIT licence](LICENSE).
