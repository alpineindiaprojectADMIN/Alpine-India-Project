# Alpine India Project

[Website](https://alpineindiaproject.com/) · [Contribute](CONTRIBUTING.md) · [Report an issue](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/new/choose) · [Security](SECURITY.md)

Alpine India Project brings attention to Indian winter athletes and mountain communities. This repository contains the public website, including the project’s mission, its priorities for the season and ways to get involved.

## Preview locally

The website is a single HTML page with CSS and JavaScript. To preview it, run this command from the repository root with Python 3 installed.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost on port 8000](http://127.0.0.1:8000/). Refresh after making changes and press **Ctrl+C** to stop the server. The preview needs no build step, credentials or cloud account.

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
| Edit copy, navigation, metadata or external links | [index.html](index.html) |
| Adjust typography, spacing or breakpoints | [css/style.css](css/style.css) |
| Change mobile navigation or motion behaviour | [js/main.js](js/main.js) |
| Update photos, the logo or the hero video | [assets](assets) and [media guidelines](CONTRIBUTING.md#content-and-media) |
| Understand the domain, hosting and email | [Architecture](docs/architecture.md) |
| Review a change, diagnose a check or roll back a release | [Maintainer guide](docs/development-workflow.md) |

## Community and licence

Follow the [code of conduct](CODE_OF_CONDUCT.md). Report security concerns [privately](SECURITY.md).

The software and documentation are available under the [MIT licence](LICENSE). Check the rights and attribution requirements for photographs, video and branding before reusing them.
