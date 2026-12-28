# Alpine India Project

[Visit the website](https://alpineindiaproject.com/) · [Architecture and email routing](docs/architecture.md) · [Deployment history](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/deployments)

Alpine India Project (AIP) promotes winter sports in India by highlighting athletes, mountain communities and opportunities to support them. This repository contains the public website.

The site is a single HTML page with responsive CSS and a small JavaScript menu. **GitHub Pages publishes the website from `main`**. GoDaddy manages the domain and DNS, and AWS handles project email.

## How a change goes live

Follow the [contributor guide](CONTRIBUTING.md) and [review workflow](docs/development-workflow.md) for every change.

```mermaid
flowchart TD
    edit["Edit a page, style or asset"] --> preview["Preview locally on desktop and mobile"]
    preview --> check{"Do the checks pass?"}
    check -->|No| edit
    check -->|Yes| commit["Commit the changes"]
    commit --> main["Push the branch and open a PR"]
    main --> qc{"AIP quality passes?"}
    qc -->|No| edit
    qc -->|Yes| merge["Admin reviews and merges into main"]
    merge --> pages["GitHub Pages builds and deploys"]
    pages --> live["Verify alpineindiaproject.com"]
```

## Preview locally

From the repository root, start a local server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local site](http://127.0.0.1:8000/) and refresh after editing. Press **Ctrl+C** to stop the server. There is no build step or package installation.

## Where to make changes

| To change | Edit |
| --- | --- |
| Page title, search description, Mission, Focus, Stories or Connect links | [index.html](index.html) |
| Colours, spacing, typography, animations and mobile layout | [css/style.css](css/style.css) |
| Mobile menu behaviour and accessibility state | [js/main.js](js/main.js) |
| Hero video and poster | [hero-video.mp4](assets/videos/hero-video.mp4) and [hero-alpine.png](assets/images/hero-alpine.png) |
| Focus card photos and site logo | [assets/images](assets/images) and [assets/logos](assets/logos) |
| Website domain | [CNAME](CNAME) and the [domain settings](docs/architecture.md#website-and-dns) |

When replacing media, keep the filename and letter case or update the matching path in `index.html`. Update image descriptions when the subject changes.

## Before publishing

- Check the hero video and its poster, the logo and the two Focus images.
- Follow the scroll arrow and each navigation link. At 780 px wide or narrower, open the menu and confirm it closes after selecting a section.
- Check that the donation and social links open the intended pages. The Email link should open a draft addressed to `contactus@alpineindiaproject.com`.
- Review the diff and stage only the intended files. Keep credentials and private account information out of this public repository.

After the change reaches `main`, check the [Pages deployment](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/actions) for your commit and verify the live page. See [troubleshooting and rollback](docs/architecture.md#troubleshooting-and-rollback) if the result differs from your preview.

## License

[MIT](LICENSE)
