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
