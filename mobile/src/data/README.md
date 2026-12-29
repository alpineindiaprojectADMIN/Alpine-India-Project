# Mobile data sources

The mobile prototype uses [fictional records](demo.ts) for the [offline scenario](../../tests/fixtures/README.md). The bundled scenarios use a clock starting at 08:10 IST. The forecast expires at 08:35 and the lift notice at 09:00. A saved trip preserves the simulation clock through restarts. Only one record is saved, using [SQLite key-value storage](storage.ts) on native platforms and [local storage](storage.web.ts) on the web. The web service worker caches only the static export. No personal trip data is sent to AIP.

These website sources are references for later work. Keep their review dates and publisher links when adapting records.

| Information | Existing source | Mobile behaviour to test |
| --- | --- | --- |
| Destination and facility names | [Guide](../../../content/guide.mjs) and [facilities](../../../content/facilities.mjs) | Choose the area manually. List facilities even when operating status is unconfirmed. |
| Area forecast | [Forecast points](../../../content/forecast.mjs) and [browser implementation](../../../js/forecast.js) | Request only the selected area. Reject unexpected units, area or time window. A missing value stays unknown. |
| Lift status | [Notice validation](../../../tools/facilities.mjs) and [expiry behaviour](../../../js/facilities.js) | Display a status only during the named operator's notice window. Restore unconfirmed status offline when the notice expires. |
| Warnings and Help | [Source review](../../../docs/research-sources.md) and [verification policy](../../../docs/content-verification.md) | Preserve the issuer, scope and validity. Keep expired notices out of the current view. |

## What belongs on the device

Keep saved destinations, reminders, meeting notes and checklists local. Show the download size and time, what works offline and which items require a connection. Refresh a pack only after its replacement validates. Recheck expiry on launch, resume, area change and while the screen is open. Delete local data on request.

Use reviewed data records as the source of truth. Avoid copying the website directory by hand or importing browser scripts that depend on the DOM. Before sharing code, compare results against the website's [forecast](../../../tests/forecast.spec.mjs) and [facility](../../../tests/facilities.spec.mjs) cases. The website build must work without installing anything in this folder.
