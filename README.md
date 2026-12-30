# Alpine India Project

[Website](https://alpineindiaproject.com/) · [Contribute](CONTRIBUTING.md) · [Report an issue](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/new/choose) · [Security](SECURITY.md)

AIP helps people find skiing and snowboarding information in India. The website brings together first-day guides, source-dated listings, a founder story, project disclosures and ways to help. The [current status](docs/current-status.md) distinguishes the development preview from the live release.

## Preview locally

The generated HTML works directly from the repository root. Use Python 3 for a local preview. Only bind the preview to your own machine.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost on port 8000](http://127.0.0.1:8000/). Refresh after making changes and press **Ctrl+C** to stop the server. No cloud account or credentials are required. To edit content, install the pinned tools following [setup](CONTRIBUTING.md#preview-and-test) and run `npm run build` before refreshing. Include the generated HTML in your change.

## Make a contribution

A useful first contribution can be a correction to a story, a reproducible mobile layout issue or an improvement to keyboard navigation. Check [open issues](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues) before starting work. For a larger change, describe the problem and your proposed approach first.

```mermaid
flowchart LR
    A["Fork and edit"] --> B["Open a pull request"]
    B --> C["Checks and review"]
    C --> D["Publish on merge"]
```

Anyone can submit a pull request from a fork. The [contributor guide](CONTRIBUTING.md) covers setup and testing. A repository administrator reviews the change and merges it after the required checks pass.

## Find your way around

| Task | Start here |
| --- | --- |
| Edit navigation or metadata | [Shared layout](tools/layout.mjs) and [build](tools/build.mjs) |
| Edit course dates, fees or locations | [Guide data](content/guide.mjs) and [source register](docs/research-sources.md) |
| Maintain the Academy and weather guide | [Learning library and mountain planning](docs/mountain-day.md) |
| Check the roadmap or triage a suggestion | [Roadmap](docs/roadmap.md) and [private workflow](docs/community-management.md) |
| Adjust typography, spacing or breakpoints | [css/style.css](css/style.css) |
| [Install the web beta](https://alpineindiaproject.com/app/) or try the native prototype | [Mobile setup](mobile/README.md) and [development stages](mobile/docs/roadmap.md) |
| Change website navigation or motion behaviour | [js/main.js](js/main.js) |
| Update photos, the logo or the hero video | [assets](assets) and [media guidelines](CONTRIBUTING.md#content-and-media) |
| Understand the domain, hosting and email | [Architecture](docs/architecture.md) |
| Review a change, diagnose a check or roll back a release | [Maintainer guide](docs/development-workflow.md) |

## Project handbook

[Founder review and release decisions](docs/founder-review.md)

- [Vision](docs/project-vision.md) · [Audit](docs/audit.md) · [Decisions](docs/decisions.md) · [Governance](docs/governance.md) · [Transparency](docs/transparency.md)
- [Volunteer onboarding](docs/volunteer-onboarding.md) · [Content guide](docs/content-guidelines.md) · [Verification](docs/content-verification.md)
- [Issue management](docs/issue-management.md) · [Draft backlog](docs/backlog.json) · [Security boundaries](docs/security.md) · [Release checklist](docs/deployment.md) · [Agent instructions](AGENTS.md)

## Community and licence

Follow the [code of conduct](CODE_OF_CONDUCT.md). Report security concerns [privately](SECURITY.md).

The software and documentation are available under the [MIT licence](LICENSE). Check the rights and attribution requirements for photographs, video and branding before reusing them.
