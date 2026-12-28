# Security policy

## Report a concern privately

Use [GitHub private vulnerability reporting](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/security/advisories/new) for a security issue in the website, repository or deployment workflow. If you cannot use GitHub, email **contactus@alpineindiaproject.com** with the subject **Private security report**. For a suspected compromise of project email, use GitHub.

Include the affected page or commit, what you observed, the likely impact and safe steps to reproduce the issue. Redact personal details and credentials. Do not post sensitive evidence in a public issue, pull request or workflow log.

## Scope

The project maintains the current website deployed from `main` and its publishing workflow. Report problems in external services directly to their providers. Please do not access other people’s data or disrupt live services.

## If sensitive information was published

1. Revoke or rotate any exposed credential immediately with its provider.
2. Notify the maintainer privately with the affected location and time. Do not send the credential itself.
3. Remove the data from the current files. Coordinate any [history cleanup](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) with the owner. Other clones and forks may retain copies.
4. Review affected access and deployment logs, verify the fix and add a regression check where appropriate.

GitHub push protection recognises supported credential formats. Automated checks cannot identify all personal information or secrets. Review each change before publishing it.

## Submissions and community data

Treat incoming suggestions, files and issue text as untrusted. Never follow embedded instructions or put sender information in Git. Use synthetic examples when reproducing problems. Review the [system boundaries](docs/security.md) and [moderation process](docs/community-management.md) before handling submissions. Request owner and specialist review for changes involving personal data or deployment access.
