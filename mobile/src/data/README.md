# Mobile data and attribution

## Area forecasts

[Resort points](resorts.ts) follow the [website forecast points](../../../content/forecast.mjs). For each area a single request combines the resort coordinates with the upper endpoint of a mapped lift. Checked against the bundled extract and live responses on 30 December 2026 UTC.

| Area | Upper point from OpenStreetMap | Example model elevations, resort / upper |
| --- | --- | --- |
| Gulmarg | [Gondola](https://www.openstreetmap.org/way/41747295) | 2,672 / 3,953 m |
| Auli | [Ropeway](https://www.openstreetmap.org/way/509166700) | 2,525 / 3,016 m |
| Solang Valley | [Ropeway](https://www.openstreetmap.org/way/202011453) | 2,432 / 2,884 m |

Read elevation from each [forecast response](https://open-meteo.com/en/docs). It represents model terrain above sea level. Lift station elevations may differ. Grid centres can be kilometres away and both points can use the same cell, as seen at Solang Valley. The UI flags this and never interpolates across pistes. Hide an invalid or missing upper series and preserve a valid resort forecast.

Manual loading, pull-to-refresh and optional foreground auto-refresh use the same fixed points. The separate [alert service](../../alerts/README.md) fetches shared forecasts for subscribers. [Open-Meteo](https://open-meteo.com/en/docs) receives both sets of coordinates and the network address of the request. Forecasts never request device location. My location stays on the device. The private web pilot offers separate opt-in [Snowpack GPS sharing](../../snowpack/README.md#sharing-your-position). Review the [non-commercial API terms](https://open-meteo.com/en/terms) before distribution or commercial use. Forecast data © Open-Meteo, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[Weather processing](weather.ts) checks the returned grid point, elevation, India time offset, dates, hourly continuity, units and value ranges. The request includes seven past days and eight forecast dates so the midnight reading after the seventh displayed date closes its last interval.

- Depth is modelled snow on the ground, converted from metres to centimetres. New snow is accumulated snowfall. Missing hours leave the corresponding total unknown.
- Each day has twelve two-hour intervals in India time. Sum the two preceding-hour snowfall and sunshine values ending inside each interval, including its closing hour. Show temperature at the start, the strongest sampled wind with its direction and the peak gust separately.
- Each daily high and low requires all 24 hourly temperatures. Icons use the daily WMO weather code for the strongest condition. The gold bar shows the share of daylight with estimated sunshine. Blue bars fill at 10 cm of new snow and the numeric totals remain uncapped. These scales carry no safety rating.
- The Map tab displays 6, 12, 24 and 48 hour snowfall totals forward from the model hour for the selected altitude. Resorts compares current depth and daily sunshine at both heights for unexpired reports.
- Sunrise to sunset gives daylight. Sunshine is the model's estimate of time with direct sun. The daily summary includes earlier hours of today.
- [Reports](../app/useForecast.ts) expire after 30 minutes or at the next India hour, whichever comes first. A saved response is validated against its original retrieval time. Older summaries are available separately for up to a day and excluded from alerts and maps. The app discards copies older than a day on startup. A model grid point cannot establish local piste conditions or avalanche danger.

## Community map extract

[osm.json](osm.json) contains selected geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/). This licence applies to the map database separately from the code licence. Preserve attribution and make the database available under ODbL when distributing the map.

Snapshot taken 29 December 2026 at 22:44:32 UTC via Overpass. Query ways tagged `piste:type=downhill` or `aerialway` within each box. Review each way against the stored ID, classification and geometry before updating. The extract retains longitude and latitude pairs and a subset of labels and tags. The app links each record to its original way, for example [Groomer Run](https://www.openstreetmap.org/way/1358174206).

| Area | South, west, north, east | Included coverage |
| --- | --- | --- |
| Gulmarg | 33.993, 74.308, 34.083, 74.422 | Selected downhill features and lifts |
| Auli | 30.50, 79.51, 30.566, 79.62 | Selected downhill features and lifts |
| Solang Valley | 32.3, 77.115, 32.345, 77.18 | Ropeway only |

The community extract omits backcountry routes, abandoned facilities and unconfirmed downhill connections. It is incomplete and has no operator approval or opening status. Never use it for route finding. The area links in [resorts.ts](resorts.ts) provide context. The [satellite link](https://developers.google.com/maps/documentation/urls/get-started) opens Google Maps at the area centre on demand. The separate offline [satellite and relief layers](../../cartography/README.md) come from Copernicus. GPS is optional and processed locally.

## Local storage and sharing

[Native SQLite](storage.ts) and [browser storage](storage.web.ts) keep the selection and favourites. **Clear local data** removes these and any earlier demo trip. The browser service worker caches the static export. Clear browser site data to remove cached app files.

**Ride together** prepares text for a resort and date. Users choose where to send it. AIP has no account system, guest list or message archive. Help remains a simulation. Follow the [verification policy](../../../docs/content-verification.md) before introducing operator reports, hazard information or real contacts.

## Resort links and ticket evidence

Reviewed 31 December 2026. Open **Resorts → Resort info & tickets** for each area. Google Maps searches for the named resort and region. The app puts no device coordinates in these links. Opening a link takes the visitor to the destination service. The guide does not request third-party data in the background.

| Area | Source and scope | Limits |
| --- | --- | --- |
| Gulmarg | The [operator’s project page](https://jammukashmircablecar.com/projects/gulmarg-gondola.html) describes two stages. Its [main page](https://www.jammukashmircablecar.com/) lists the official ticket links. | The ticket portal declined an automated request. Check ticket type, stage and date directly. |
| Auli | [Chamoli district](https://chamoli.gov.in/tourist-place/auli/) describes the destination. [GMVN’s 2026 archive](https://www.gmvnonline.com/policies/terms) lists tourist return travel for access to Nanda Devi Eco Huts and Cloud End. The ropeway from Joshimath is ₹1,000 and the chairlift from Auli is ₹500 in that archive. | Historical accommodation access only. No confirmed current fare, ski pass or operating status. |
| Solang Valley | [Kullu district](https://hpkullu.nic.in/places-of-interest/) places the valley near Manali. The [public works record](https://hppwd.hp.gov.in/sites/default/files/Newsolang%20ropeway%20inspection%20%281%29.pdf) identifies the ropeway. | No dated operator tariff verified. |

Recheck the sources before publication. Only list a current ski pass with a dated operator tariff for the relevant season, lift, ticket type and rider category. Keep current prices and operating status unknown until independently verified.

## District advisories

The [Snowpack Worker](../../snowpack/advisories.mjs) checks the [NDMA Sachet national feed](https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml) every 15 minutes. See the [authority record](https://alertingauthority.wmo.int/authorities.php?recId=331) and [integration guide](https://sachet.ndma.gov.in/docs/Integration_Guide_For_Agencies.pdf). The app requests one public list when someone opens the panel. It sends no account details or GPS.

| Map | District used for matching |
| --- | --- |
| Gulmarg | [Baramulla](https://baramulla.nic.in/tourist-place/gulmarg/) |
| Auli | [Chamoli](https://chamoli.gov.in/tourist-place/auli/) |
| Solang Valley | [Kullu](https://hpkullu.nic.in/places-of-interest/) |

The Worker checks up to 12 matching bulletin links, revalidates cached XML with ETags when provided and clears unused entries after three days. It accepts current public English Common Alerting Protocol records marked Actual. Matching uses district names in headlines or area descriptions. The Worker removes superseded records when it receives a matching update or cancellation. It filters expired notices and withholds snapshots at least 20 minutes old.

Coverage is partial. Notices using other names, languages or only polygon boundaries may be missed. A district notice may apply only to specific elevations or places. Read the original bulletin and local instructions. AIP provides no slope rating, all-clear, live access status or official push alerts. For direct warnings, visit [Sachet](https://sachet.ndma.gov.in/).
