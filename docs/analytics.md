# Website traffic and search performance

[Public configuration](../content/analytics.mjs) · [Page generator](../tools/layout.mjs) · [Release checklist](deployment.md)

A null entry disables that integration. Only publish the two public values supplied by the site owner. Confirm the destination account before approving any change. Never put credentials, API keys or session data in the repository.

## Cloudflare Web Analytics

1. In [Cloudflare Web Analytics](https://dash.cloudflare.com/?to=/:account/web-analytics), follow the [manual installation for sites outside Cloudflare](https://developers.cloudflare.com/web-analytics/get-started/). Add `alpineindiaproject.com` as a hostname. Keep hosting and DNS as they are.
2. In **Manage site**, copy only the 32-character public site token from the snippet into `cloudflareSiteToken`. The generator supplies the script, [connection policy](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/) and disclosure on the transparency page.
3. After deployment, confirm the script loads once and that the dashboard receives visits. Allow several minutes. Test the weather page. Confirm that the Share an idea and Respect the mountains pages load no analytics script. Ad blockers and disabled JavaScript can reduce the counts.

The [dashboard dimensions](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/) include referring sites, countries and browsers. This setup tracks page views and performance. It adds no custom events for clicks, payments, form entries, watch history or pledges. Review the [provider's privacy description](https://www.cloudflare.com/web-analytics/) before enabling the service.

## Google Search Console

1. In [Search Console](https://search.google.com/search-console/), use the owner's Google account to add a **URL prefix** property for `https://alpineindiaproject.com/`. If the property is already verified, skip the tag.
2. Choose [HTML tag verification](https://support.google.com/webmasters/answer/9008080?hl=en). Copy only the value of the meta tag's `content` attribute into `googleVerification`. Publishing this tag allows the account that generated it to verify ownership. Review the issuing account privately.
3. After deployment, confirm the tag is in the live homepage head and click **Verify** in Search Console. Submit [sitemap.xml](https://alpineindiaproject.com/sitemap.xml) under **Sitemaps**. Keep the tag in place while relying on this verification method.
4. Use **Performance** to review Google Search clicks, impressions and queries. This is a separate report from site traffic.

## Secret scanning

The public Cloudflare site identifier matches Gitleaks’ generic API key pattern. [The scanner configuration](../.gitleaks.toml) keeps the default rules and excepts only the exact public value in the configuration file and root HTML pages. Changing the identifier triggers review. Check any new identifier against the owner's public embed snippet before updating the exception. Keep the previous public value covered for history scans.

## Test coverage

The site checks validate the tags and page exclusions in the generated HTML. Browser tests and Lighthouse block Cloudflare requests to avoid counting test traffic. The performance score excludes the external script. Confirm delivery and reporting on the live site after deployment.

## Change and rollback

Run `npm run build`, review generated changes including the [content register](content-verification.md), then run `npm run qc` and `npm run check:history`. Publish through a reviewed PR. Set either value to null and repeat the release steps to remove its markup. Review Search Console ownership separately before removing a verification method. Removing website code does not delete provider accounts or historic reports.

## Search visibility

Each page has a distinct title and description. The homepage names Alpine India Project (AIP) as the website and publisher in JSON-LD. Keep the name, logo and canonical URL consistent with the public site. Only describe services and information visitors can find on that page. Review the calendar title and description whenever the featured institutes, locations or disciplines change.

1. After deployment, check the homepage, [forecast](https://alpineindiaproject.com/conditions.html), [training comparison](https://alpineindiaproject.com/training.html) and [course calendar](https://alpineindiaproject.com/opportunities.html) in [URL Inspection](https://support.google.com/webmasters/answer/9012289?hl=en). Compare the indexed version and the live page. Investigate exclusions or an unexpected Google-selected canonical. Inspect the homepage JSON-LD with the [Schema Markup Validator](https://validator.schema.org/).
2. In [Search Console Performance](https://support.google.com/webmasters/answer/7576553?hl=en), filter by page, then look at the queries bringing impressions and clicks. Keep a private baseline for India and a separate view for all countries. Compare similar periods once a few weeks of data are available. Snowfall and course announcements can affect demand.
3. For a query with many impressions and few clicks, check whether the title and opening paragraph answer the question. If visitors seek specific places, prioritise a useful guide with original local detail and direct sources. Avoid near-identical pages for different place names.
4. Run `npm run check:site` before publishing. It checks generated HTML, search metadata, the homepage identity and sitemap entries. Only Search Console can show the property's actual indexing and query data. Google may select different titles and snippets.

## Mobile beta

The website beacon stays out of `/app/`. Only the published web beta offers **Allow counts**. Testers can decline, change the setting in **Resorts** or clear local data. A privacy signal or unavailable storage disables counting. Each browser or separately installed copy can have its own choice. A tester who wants to help measure installs should open the home screen app online and opt in there.

Use **First standalone opens** as the closest estimate of testers launching an installed copy. It includes existing installs first observed after consent. The [browser install signal](https://web.dev/learn/pwa/detection/) has limited support and may overlap that figure. Never sum them. **Active today** and **Active this month** count the first observed open per browser storage area in that calendar period in India. **Returning today** counts profiles active on a previous day. Opens include reloads. Feedback and feature counts measure taps, including requests that may later fail. No issue or message is created.

Counts can be missed, repeated or spoofed. Offline events are dropped, blockers can prevent delivery and multiple tabs, cleared storage or a new opt-in can repeat firsts. Use these figures for trends only. Physical iPhone and Android installation flows still need device testing.

### Operations

- The [Worker](../mobile/metrics/worker.mjs) accepts a small fixed vocabulary at `POST /event`. Cloudflare processes connection metadata. The Worker writes only day, metric and count to D1. Invocation logs and preview URLs are disabled. A daily job at 00:05 IST removes days outside the latest 90. The [dashboard](../mobile/metrics/dashboard.mjs) requires authentication over HTTPS and sends no third-party requests.
- Pages and CI never deploy this service. For an approved deployment use a private copy of [the configuration](../mobile/metrics/wrangler.jsonc) outside Git with the real D1 binding and absolute Worker entry path. Initialise a new database with the exported schema. Use Wrangler to deploy with the secret `DASHBOARD_HASH`, the hex SHA-256 digest of the full HTTP Basic Authorization header for a random high-entropy password. Keep the password in a password manager. A missing secret blocks dashboard access.
- Verify that unsigned reads get 401 and an authenticated read works. Test events with an isolated database. Check the schedule, logging settings and free-tier usage. The origin check limits browser submissions but cannot authenticate public clients. Disable the Worker route if abuse occurs. The app remains usable without it. Keep the cleanup schedule running, and restore the previous reviewed version if necessary.
- For a new release, update the allowed version in the client, Worker and report together. Retain previous codes while older installed copies remain active. Review data collection before adding fields.
