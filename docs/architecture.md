# Website architecture

[Project overview](../README.md) · [Maintainer guide](development-workflow.md)

The website is static. GitHub Pages serves the files committed to `main`. GoDaddy manages the domain and DNS. AWS handles incoming email. A website release needs no access to the mail service.

## Content and publication

```mermaid
flowchart LR
    A[Reviewed records] --> B[Local Node build]
    B --> C[Static HTML]
    C --> D[GitHub checks]
    D --> E[Administrator review]
```

The [generator](../tools/build.mjs) writes root HTML plus robots and sitemap. Committed pages work without a JavaScript runtime on the server. CI regenerates in memory and fails on drift. Browser JavaScript adds menus, date states, local filtering, optional video and the email draft. See [moderation](community-management.md). The public roadmap is a reviewed snapshot. No privileged fetch runs in the browser.

## Website and DNS

```mermaid
flowchart LR
    A["main"] -->|Publish| B["GitHub Pages"]
    B -->|HTTPS| C["Browser"]
    D["GoDaddy DNS"] -->|Site address| C
    C -->|Visitor requests area forecast| E["Open-Meteo"]
    E -->|Forecast data| C
    C -->|Mobile beta opt-in| F["Cloudflare Worker"]
    F -->|Daily totals| G["D1"]
    C -->|Optional phone alerts| H["Alerts Worker"]
    H -->|Subscriptions| I["Separate D1"]
```

The browser resolves [alpineindiaproject.com](https://alpineindiaproject.com/) through DNS, then requests the page and media from GitHub Pages. The site loads the Inter typeface from Google Fonts. [Cloudflare Web Analytics](analytics.md) measures visits and page performance on guide pages except Share an idea and Respect the mountains. The homepage also contains a static Google Search Console verification tag. On the [weather page](../conditions.html#forecast), the browser contacts Open-Meteo when a visitor requests a forecast. The page validates the response before displaying it. Social, support, video and official warning links open external sites. The [Academy](mountain-day.md) can save watched video IDs in browser storage with permission. The static guide has no checkout or application database. The [mobile counters](analytics.md#mobile-beta) run separately.

| Component | Configuration |
| --- | --- |
| Publishing source | Repository root on `main`. Verify in [Pages settings](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/settings/pages). |
| Custom domain | The [CNAME file](../CNAME) contains `alpineindiaproject.com`. |
| Root DNS records | GoDaddy’s A records point to the [GitHub Pages addresses](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). |
| Alternate hostname | The DNS CNAME for `www` points to `alpineindiaprojectadmin.github.io`. GitHub redirects visitors to the root domain. |

[Pages build settings](../_config.yml) exclude contributor guides, tests and development tools from the published site. They remain available in the public repository.

A domain change requires coordination between the Pages settings and DNS. Editing the repository’s `CNAME` file alone cannot update GoDaddy. Preserve the MX and email authentication records when changing website hosting.

## Email delivery

```mermaid
flowchart LR
    A["Sender’s mail provider"] -->|Email| B["Amazon SES"]
    B -->|Receipt rule| C["Amazon WorkMail"]
```

The Email link opens the visitor’s mail app. After the visitor sends the message, their provider looks up the domain’s MX record and delivers it to Amazon SES in US East (N. Virginia). WorkMail routes the public alias `contactus@alpineindiaproject.com` to the project inbox.

Both `alpineindiaproject.com` and `alpineindiaproject.org` use the AWS mail endpoint. A receiving domain still needs a configured mailbox or alias for each intended address.

> **Mail migration due before 31 March 2027.** [AWS is ending WorkMail support](https://docs.aws.amazon.com/workmail/latest/adminguide/workmail-end-of-support.html). Migrate the mailbox and aliases, update DNS, verify incoming and outgoing delivery, and revise this guide when the migration is complete.
