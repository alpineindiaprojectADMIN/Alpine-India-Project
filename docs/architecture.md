# Website architecture

[Project overview](../README.md) · [Maintainer guide](development-workflow.md)

The website is static. GitHub Pages serves the files committed to `main`. GoDaddy manages the domain and DNS. AWS handles incoming email. A website release needs no access to the mail service.

## Website and DNS

```mermaid
flowchart LR
    A["main"] -->|Publish| B["GitHub Pages"]
    B -->|HTTPS| C["Browser"]
    D["GoDaddy DNS"] -->|Site address| C
```

The browser resolves [alpineindiaproject.com](https://alpineindiaproject.com/) through DNS, then requests the page and media from GitHub Pages. The site loads the Inter typeface from Google Fonts. Donation and social links open external sites. The repository contains no application server, checkout or database.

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
