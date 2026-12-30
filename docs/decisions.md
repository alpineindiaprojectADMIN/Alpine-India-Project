# Design and operations decisions

| Decision | Reason | Reconsider when |
| --- | --- | --- |
| Keep static root HTML generated with Node and checked into Git | Works with existing Pages and npm. Readers have content without scripts. No new dependencies. | Translation volume or editorial workflow exceeds simple records |
| Fetch area forecasts only on request | Three fixed public points avoid GPS and free-text location queries. Official observations and warnings remain separate. | Usage approaches provider quotas, terms change, or measured observations become available |
| Static local directories, no map tiles | Place-level evidence often lacks suitable licensed coordinates. A region filter also works without a map. | Carefully verified points, licences and accessible equivalent exist |
| Use the existing film on demand | Avoid a large automatic transfer and unwanted movement. The poster is a compressed still from the existing clip. | Actual mobile evidence supports another choice |
| Private mail drafts and human review | Works without a new processor or public account. No delivery guarantee. | Volume justifies a separately approved endpoint |
| Reviewed roadmap snapshot | No browser credential or uncontrolled publication. Interest arrives by email. | Staff can operate a moderated voting service |
| Keep the Mountain Pledge on the page | A private checklist needs no identity, stored answers or public tally. Local cleanup planning stays separate. | A community partner requests an event with a reviewed privacy and waste management plan |
| Configure [traffic measurement](analytics.md) at build time | Keep the Google ownership tag on the homepage and exclude idea drafts and the Mountain Pledge from Cloudflare Web Analytics. The owner supplied both public values. | The owner changes dashboards, tracking scope or account access |
| Describe the site and publisher in the homepage HTML | Give search engines the same name, address and logo visitors see. Keep forecasts, seasonal dates and third-party courses out of the identity markup. See [search checks](analytics.md#search-visibility). | The name, domain, publisher, logo or scope of the course calendar changes |
| Keep the mobile pilot in [mobile/](../mobile/README.md) | Contributors can review one plan alongside the website. Separate dependencies and a Pages exclusion keep website publishing independent. | Device testing supports a platform choice or a separate release team needs its own repository |
| Test a shared Expo app on native platforms and the web | Bundle attributed community maps and keep favourites local. Load forecasts only on request. Use private chat invitations so AIP stores no participant records. Help stays simulated. | Device tests, operator review or a demonstrated need for shared groups changes the design |
| Host the installable web beta at `/app/` | The existing Pages deployment serves a reviewed export. The worker only handles app files. Website DNS and hosting stay unchanged. | If a separate origin is needed for accounts, private content or release isolation, review hosting and browser storage before migrating. |
| Measure the [mobile beta](analytics.md#mobile-beta) with opt-in counters | The owner approved a Cloudflare Worker and D1 on the free tier. Store only daily totals for 90 days. Keep the dashboard private and the app functional without the service. | Revisit before adding dimensions, public reporting, identifiers or paid capacity. |
| Keep integrations optional | The owner confirmed the external support link. Visitors can also contact the community directly. | A destination changes or visitors report access problems |
| Retain existing MIT licence and QC | Preserves prior terms, protections and media caveats. | Owner and rights holders authorise a change |

No paid service is activated. Existing domain, mailbox and any Actions or Pages usage remain under current plans. Extra tests consume runner minutes. New backend services, map hosting, file storage and messaging providers need separate cost and privacy review.
