# AIP Academy and mountain planning

[Academy](../academy.html) · [Weather and warnings](../conditions.html) · [Source register](research-sources.md)

## A first trip

A learner can follow a short ski or snowboard series, check their understanding, compare instructors and prepare for a day on snow without creating an account. Before departure, they can consult the original warnings and print a checklist for use when the connection drops.

```mermaid
flowchart LR
    A[Choose a sport] --> B[Watch lessons]
    B --> C[Check understanding]
    C --> D[Plan a lesson]
    D --> E[Consult official sources]
    E --> F[Print a day checklist]
```

## Mountain care

The [fifth Academy topic](../academy.html#stewardship) pairs two short videos with a question about food waste. The [guide](../respect-the-mountains.html) covers preparation, conduct on snow and the trip home. The printable day checklist includes a refillable bottle and a waste bag.

The [Mountain Pledge](../respect-the-mountains.html#pledge) is a personal checklist. Its [script](../js/pledge.js) uses the current page only. It sends nothing and writes no storage. Without JavaScript the five checkboxes still work. AIP cannot count participants. The [local cleanup](../roadmap.html#cleanup) remains a proposal.

Update [trip advice and commitments](../content/stewardship.mjs) alongside the [guide template](../tools/stewardship.mjs) and the [source register](research-sources.md). Recheck the local advisory before release. Verify video playback on an Indian connection and test the pledge with a screen reader on a phone.

## Weather pilot

Use **Weather and warnings** or a forecast link in Explore. Select Gulmarg, Auli or Solang Valley, then **Show forecast**. A link can select an area but cannot initiate the request. The [forecast script](../js/forecast.js) sends only the chosen [area point](../content/forecast.mjs), time settings and requested variables to Open-Meteo. The provider sees the visitor’s IP address. The request omits credentials and the referrer. No GPS permission, persistent forecast storage, background polling or API key is used.

The snow card leads with estimated depth at the latest whole hour in India. The three snowfall totals cover the previous 24 hours, the previous 168 hours and the next 24 hours from that same time. The last day is part of the last week. Missing hours suppress the affected totals. An hourly forecast of zero can coincide with deep snow.

The weather panel gives temperature, wind and visibility at the next whole hour. Hourly snowfall and maximum gust refer to the hour ending then. **Show all 24 hours** lets a rider check the following morning. Daily values cover calendar days, including elapsed hours today. The retrieval time is separate from any model run time. AIP hides the result after at most 30 minutes or at the next hour, whichever comes first. A lost connection leaves the unexpired result visible with an offline notice. Changing destination or requesting a refresh clears the previous result.

Check the [source register](research-sources.md) and inspect the selected coordinates on every change. The [browser tests](../tests/forecast.spec.mjs) use synthetic data. Before release, request each forecast on a phone in India, verify its elevation and timestamps against the provider, and ask a local practitioner to review the scope and wording. Compare official observations independently. Keep [issue #43](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/43) open for measured station data and local review. If the provider or terms become unsuitable, remove the script mapping and forecast connection permission in [layout](../tools/layout.mjs), rebuild, and retain the official report links.

## Last snowfall and facilities

The report groups consecutive positive hourly snowfall estimates in the last 168 complete hours. It shows the most recent group and its sum. A gap after the last snowy hour makes the latest time unknown. A gap immediately before the group or the start of the seven-day record can truncate its amount. Fresh snow here means new precipitation over 24 hours. An actual loose surface layer requires a separate local measurement.

[Facility records](../content/facilities.mjs) cover the eight destinations in Explore. Open a destination from [Lifts and facilities](../conditions.html#facilities) without requesting weather. The [generator](../tools/facilities.mjs) verifies notice fields. The [browser](../js/facilities.js) shows each active notice and its expiry, and counts only facilities explicitly confirmed open. With scripts disabled every status remains unconfirmed.

For a status change, verify a public statement from the responsible operator for the exact facility. Add an optional `notice` with `status` (Open, Closed, Limited or On hold), `issued`, `expires` and the operator's HTTPS `url`. Use same-day India timestamps with minutes and the +05:30 offset. The source and notice must share an origin. Where the current inventory cites a district, inspection or study, review and replace that reference with the operator's own facility page before using a notice from that operator. A ticket listing, weather model, prior day or scheduled course cannot establish operation. Omit the notice when validity or authority is unclear.

Review the operator publication and both time limits before merging, refresh the page digest, and remove withdrawn notices immediately. Static publishing requires a reviewed release for each update. No automated operator feed is connected. Keep [issue #52](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/52) open for verified disruptions.

## What stays on the device

The [Academy script](../js/academy.js) counts videos a visitor marks as watched. Selecting **Save on this device** stores the marked public video IDs in browser storage under `aip.academy.v1`. On a shared browser the next user can see the selection. Turning saving off removes that key. **Clear progress** also clears the ticks. If storage is blocked, the lessons remain available and the page explains the limitation. Quiz answers, trip notes, names and positions are never sent to AIP.

Video links open the original publisher on YouTube. AIP embeds no player and makes no request to YouTube on page load. Watching a video or answering a question has no bearing on enrolment or certification.

## How to check a change

1. Edit the [source records](../content/mountain.mjs) and [page generator](../tools/mountain.mjs). Check the original author, language, sequence, duration, URL and review date. Verify each video still opens from India. Review the tracks at least every 90 days and after a correction.
2. Check weather and bulletin links before release and weekly in season. Ask a qualified local practitioner to review safety wording, including the limits of coverage. Remove misleading or broken sources immediately. An empty or expired report cannot establish safety.
3. Run `npm run build`, `npm run qc` and `npm run check:history`. Inspect the A4 checklist and test with mobile data off, storage blocked and JavaScript disabled. Verify the dial link by inspecting its destination. Never place an emergency test call.
4. Request an administrator review. Keep dates attached to sources and route corrections privately.

## What to pilot next

Start with one ski area and one local reviewer. A useful first pilot lets a learner find a forecast, distinguish measured snow depth from new snowfall, identify an outdated report, and locate emergency help without signing in. Stop if testers mistake a missing bulletin for an all-clear.

| Workstream | Public proposals | First evidence needed |
| --- | --- | --- |
| Mountain conditions | [Weather and snow #43](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/43), [avalanche bulletins #44](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/44) | Named issuing authority, coverage, update cadence, expiry and a human reviewer |
| Ski area access | [Piste maps #45](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/45), [webcams #46](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/46), [disruptions #52](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/52) | Operator permission, dated observations, accessibility and a way to retire stale data |
| Emergency help | [Low-connectivity help #47](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/47) | Local responder review, verified contacts and tests without network or GPS |
| Academy | [Backcountry education #48](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/48), [bilingual lessons #51](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/51) | Qualified local review, original summaries, accessible language and supervised training options |
| Mobile and accounts | [Android and iOS #49](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/49), [future course accounts #50](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/50) | Test guest use and offline recovery before adding an account, identity data or enrolment |

## Mobile design proposal

The [mobile roadmap](../mobile/docs/roadmap.md) carries this original proposal into the prototype. Compare the Learn tab below with an Explore tab that includes Learn. Use the [device checks](../mobile/tests/README.md) to record the decision.

Give visitors four destinations and keep **Help** visible from each. Use large touch targets for gloves, readable labels in sunlight, a low-data option, text alternatives to maps and explicit update times in India time.

| Screen | What a visitor can do |
| --- | --- |
| Today | Choose a destination manually. Compare the current forecast, last observation and official warnings. Check the last bus and lesson changes. |
| Map | Open an approved area map or accessible facility list. Find the meeting point, rental desk and patrol. Keep operating status separately dated. |
| Learn | Resume a lesson, read a low-data Hindi or English guide, review the packing list and prepare questions for an instructor. |
| Saved | Download or delete one trip pack. Show its size, download time, source dates and what needs a connection. |
| Help | Read the emergency number and access local contacts. Offer a user-controlled location preview only after review. AIP cannot dispatch responders. |

Test a guest trip on a low-cost Android phone and an iPhone first. Compare an installable web version with native development using offline startup, access with one hand, storage loss and battery use. Consider optional accounts only when learners need cross-device progress or a real course provider needs enrolment. Separate self-reported progress from assessed qualifications.
