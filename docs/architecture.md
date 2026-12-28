# Alpine India Project architecture

[Project guide](../README.md) · [Live site](https://alpineindiaproject.com/)

Verified on 28 December 2026. The website and project email share a domain but use separate services. A website update goes through GitHub Pages. Email delivery depends on DNS and AWS.

## Website and DNS

```mermaid
flowchart TD
    visit["Visitor opens alpineindiaproject.com"] --> lookup["Browser looks up the domain"]
    dns["GoDaddy DNS"] -->|GitHub Pages addresses| lookup
    lookup -->|Browser requests the page over HTTPS| pages["GitHub Pages"]
    repo["GitHub repository · main"] -->|Publish site files| pages
    pages -->|HTML, CSS, JavaScript and media| render["Browser displays the site"]
    fonts["Google Fonts"] -->|Inter typeface| render
```

GoDaddy is the registrar and DNS provider for `alpineindiaproject.com`. The browser uses DNS to find GitHub Pages and then downloads the website directly from GitHub. The site has no application server, database or checkout of its own. Donations open Buy Me a Coffee, and social links open their respective platforms.

| Name or setting | Current value | Purpose |
| --- | --- | --- |
| Root domain (`@`) | Four GitHub Pages A records | Directs visitors to GitHub Pages |
| `www` | CNAME to `alpineindiaprojectadmin.github.io` | Lets GitHub redirect visitors to the root domain |
| [Repository CNAME file](../CNAME) | `alpineindiaproject.com` | Records the custom domain for this Pages site |
| [GitHub Pages settings](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/settings/pages) | `main`, repository root | Controls which files GitHub publishes |

The repository's `CNAME` file and the DNS record named `www` serve different purposes. For a domain change, review both the Pages settings and the [DNS records required by GitHub](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Preserve the mail records when changing web hosting.

## Contact and email delivery

```mermaid
flowchart TD
    link["Visitor chooses Email in Connect"] -->|mailto link| draft["Email app opens a draft"]
    draft -->|Visitor sends the message| sender["Sender's mail provider"]
    mx["MX record for alpineindiaproject.com"] -->|Provides AWS mail endpoint| sender
    sender -->|Deliver message| ses["Amazon SES in us-east-1"]
    ses -->|Receipt rule| mail["Amazon WorkMail"]
    mail -->|Resolve the contact alias| inbox["Project inbox"]
```

The public contact address is `contactus@alpineindiaproject.com`. The visitor's email app sends the message. GitHub Pages does not process or store it.

Both `alpineindiaproject.com` and `alpineindiaproject.org` have MX records pointing to `inbound-smtp.us-east-1.amazonaws.com` in US East (N. Virginia). An MX record identifies the receiving service. Each recipient address also needs a mailbox or alias on that service.

**Maintenance deadline** — [AWS ends support for Amazon WorkMail on 31 March 2027](https://docs.aws.amazon.com/workmail/latest/adminguide/workmail-end-of-support.html). Before then, migrate the mailbox and aliases, update mail DNS records, test incoming and outgoing mail, and revise this diagram.

## Troubleshooting and rollback

| Symptom | First check |
| --- | --- |
| The live page shows an older version | Compare the latest successful [deployment](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/deployments) with the intended commit on `main`. Check the [build log](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/actions) and refresh the browser. |
| Images or video work locally but fail online | Confirm the files were committed and their paths match `index.html` exactly, including letter case. |
| The root domain or `www` stops working | Check the Pages custom domain and HTTPS status, then compare GoDaddy's A and CNAME records with GitHub's requirements. |
| The Email button does nothing | Check the device's default email app and the `mailto:` link in [index.html](../index.html). |
| A sent message bounces | Check the recipient alias, the domain's MX records and the SES receipt rule for WorkMail. |

To undo a faulty site change, identify the commit that introduced it and run `git revert <commit-sha>` on a clean branch. Preview the result, publish the revert through `main` and verify the new deployment. A Git revert affects repository files only. Changes made directly in GoDaddy or AWS must be undone in those services.
