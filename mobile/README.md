# AIP Mobile · Android and iPhone

**v0.8 · District advisories and Snowpack.** Try Gulmarg, Auli and Solang Valley in a shared Expo and React Native app. The [website](../README.md) runs independently. Weather is modelled, community maps are incomplete and Help is simulated. Never use this prototype for navigation, safety decisions or emergency calls.

[Development stages](docs/roadmap.md) · [Data sources](src/data/README.md) · [Device tests](tests/README.md) · [Prototype issue #49](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/49)

Open **Forecast → Avalanche & area advisories** for district notices with the issuing source and India time. Check the original and follow local instructions. Missing or expired records leave conditions unknown. [Coverage and limitations](src/data/README.md#district-advisories)

## Profile and Snowpack

As a guest, open **Profile** to save a nickname, sport and home resort on this device. The home shortcut selects a forecast. Other people using the same browser or device can read this profile. **Edit profile → Remove profile** leaves favourites and alerts in place.

The [private account pilot](snowpack/README.md) connects Profile, favourites and Snowpack with one Google or verified email sign-in. Use **Continue in AIP** to stay signed in on the web app for up to seven days. Guest imports are optional. Native development previews open the account service in a browser. Keep the pilot restricted pending review.

In the web pilot, open **Profile → Open Snowpack → Packs & trips**. Start a private pack, request to join one or plan a ride with a public meeting point. A public pack is discoverable only inside the pilot.

Open **Map → Snowpack map** to see positions shared with you. To share yours, choose individual riders, review the duration and confirm. A one-time point lasts up to 15 minutes even after leaving Map. Live updates end when you leave Map. Use **Stop GPS sharing** online to withdraw a point. [Privacy and expiry](snowpack/README.md#sharing-your-position)

Under **Private invitations**, choose a resort and preview a wave for today or an invitation for another date. Only share or copy if you want to send the displayed text in your own chat. Neither action includes profile details or device coordinates. Guest invitations use your chat and keep no guest list.

**How to read the app** works offline. **AIP Academy** opens the website. In **Resorts**, expand **Resort info & tickets** for a Google Maps search and [official sources and fare limits](src/data/README.md#resort-links-and-ticket-evidence).

Preview with sample data · [Unavailable notices](docs/previews/DistrictNotices.png) · [Pack controls](docs/previews/Packs.png) · [GPS consent](docs/previews/ShareReview.png)

[Profile preview](docs/previews/Profile.png) · [Resort details](docs/previews/ResortInfo.png)

## Install the web beta

Open [AIP Mobile](https://alpineindiaproject.com/app/) on a phone. In Safari on iPhone, tap Share and choose **Add to Home Screen**. In Chrome on Android, open the browser menu and choose **Add to Home screen** or **Install app**. Open the installed app online first. Go to Resorts and wait for **Preview ready offline** before disconnecting.

The browser stores favourites on the device and caches the app, maps and fonts. Clearing site data or device storage pressure can remove them. Weather needs an internet connection. Help is simulated. See [the release process](../docs/deployment.md#mobile-web-beta) for browser checks and rollback.

The published web beta offers [optional counts](../docs/analytics.md#mobile-beta). Change your choice or tap a feedback button in **Resorts**. The local preview and native builds do not send counts.

## Explore a mountain

Open **Map** and switch between shaded **Terrain** and dated **Satellite** imagery. Select a lift or piste to fit the view to it. Use **Hide labels** for a clear view. Tap elsewhere for approximate elevation. Drag, pinch or use the zoom buttons. On the web, focus the map and use arrow keys and plus or minus. **Expand** opens a larger view with landscape controls.

**My location** requests a single foreground fix on demand. AIP displays it locally for up to a minute. AIP never records a track or sends the fix to analytics, maps or weather services. The map remains usable when permission is denied. Only use it for orientation. Coverage is incomplete. See [map credits and limits](cartography/README.md).

## Refresh and alerts

1. Open Forecast. Pull down at the top or use the refresh button. **Weather alerts & refresh** lets you enable automatic updates for that resort. The app remembers the last selection.
2. Choose the alert height, fresh or forecast snow, gusts and a minimum temperature. Settings are per resort. The app checks only current model estimates. Use **View old forecast** to see a dated summary for up to 24 hours after retrieval.
3. For [phone notifications](alerts/README.md), select a threshold or morning hour, then choose **Set up phone alerts** and **Confirm phone alerts**. Allow notifications in the browser. This works separately from optional analytics. Changes to phone settings require another confirmation.
4. Use **Remove phone alerts** while connected before clearing browser data. AIP’s **Clear local data** also removes the subscription, weather copies, choices and favourites.

## Try the local preview

Use Node 22.22.2 or later in the 22.x series and npm. From the repository root run the following commands in one terminal.

```sh
cd mobile
npm ci --ignore-scripts --no-audit
npm run build:web
npm run preview
```

Open [the local preview](http://127.0.0.1:4175/) on the same computer. The server binds to the loopback address and serves only the mobile export. Use a dedicated origin for this demo because the service worker caches the full app at the origin root. Stop with Ctrl+C.

If an older preview still shows the trip checklist, open [the resort preview](http://127.0.0.1:4175/resorts.html) once while the server is running. Refresh any older tabs. This keeps favourites in place. Subsequent page loads check the server for updated HTML and use the last complete export offline.

1. Open **Resorts**, choose an area and mark a favourite. Use **Change resort** to switch.
2. Load a forecast and switch between **Resort** and **Upper lift**. Each card shows its model altitude, temperature and snow depth. Swipe the week or use the arrows. Compare gold sunshine bars, blue snowfall bars and hourly temperature extremes. Tap a day for its sunshine chart and two-hour details in India time.
3. On **Map**, compare the next 6, 12, 24 or 48 hours of snowfall at the selected altitude. Filter lifts and pistes or select a feature from the list. Solang Valley has only a ropeway in this extract. Satellite images are built in. The Google Maps link opens separately.
4. Choose **Ride together** on Forecast, pick a date and preview an invitation. People can reply in your own chat. Cancel the share sheet when testing.
5. Wait for offline readiness in **Resorts**. Reopen the app offline to check maps and favourites. Forecasts need connectivity after restart. **Clear local data** also removes earlier demo trip notes.

[Home](docs/previews/Home.png) · [Forecast](docs/previews/Forecast.png) · [Week](docs/previews/Week.png) · [Two-hour detail](docs/previews/Details.png) · [Terrain](docs/previews/Map.png) · [Satellite](docs/previews/MapSatellite.png) · [Resorts](docs/previews/Resorts.png) · [Invitation](docs/previews/Ride.png) · [Help](docs/previews/Help.png)

Illustrative capture from 30 December 2026 IST. Hourly [Open-Meteo](https://open-meteo.com/) model data aggregated for display under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Map previews include [modified Copernicus terrain and Sentinel-2 imagery](cartography/README.md#data-credits). Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

## Native development and release

Run `npm start` inside `mobile/` for the Expo development server, or `npm run web` for browser development. Offline cold starts in the browser require the export above. Use compatible releases of Expo Go and the Expo SDK. [Expo’s device instructions](https://docs.expo.dev/get-started/start-developing/) cover the QR code and matching Expo account sign-in for physical iPhones. An Expo Go session depends on the development server. Verify offline cold starts in a standalone build on both platforms before a pilot.

`npm run build:native` exports Android and iOS JavaScript bundles and assets under `build/native/`. Signing, device builds, distribution and store accounts are separate later steps. No AWS service, API key or paid account is required for the local browser tests. See [Apple membership](https://developer.apple.com/programs/whats-included/) and [Play Console registration](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en) before release.

## Source layout

| Area | Folder | First task |
| --- | --- | --- |
| Navigation | [src/app](src/app/) | Three tabs with persistent Help, local preferences and on-demand forecasts. |
| Forecast | [src/features/today](src/features/today/) | Review snow, sunshine and wind by date and prepare an invitation. |
| Map | [src/features/map](src/features/map/) | Switch between an area map and a list of facilities with the same filters. |
| Profile | [src/features/profile](src/features/profile/) | Manage a guest or synced profile, open the guide and use Snowpack. |
| Resorts | [src/features/explore](src/features/explore/) | Choose an area, manage favourites and try the learning question. |
| Help | [src/features/help](src/features/help/) | Simulate help actions without placing calls. |
| Shared controls | [src/ui](src/ui/) | Use large touch targets and readable text labels for state, time and source. |
| Data and storage | [src/data](src/data/) | Validate incoming data and expire time-sensitive information. |
| Media | [assets](assets/) | Keep approved mobile assets with attribution and reuse rights. |
| Testing | [tests](tests/) | Compare forecast, map and offline behaviour across platforms. |

## Start contributing

1. Read [the stages](docs/roadmap.md) and the [issue guide](../docs/issue-management.md). Start with the offline comparison in [#28](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/28).
2. Use [fictional scenarios](tests/fixtures/README.md) until the relevant source, permission and local review are in place. Keep personal details, device logs and precise tracks out of Git.
3. Follow [the contributor workflow](../CONTRIBUTING.md) from the repository root. Include the stage, devices tested and remaining gaps in the PR. Update the stage only when the evidence is available.

## Website boundary

GitHub Pages excludes `mobile/`. Only the reviewed static export under [app](../app/) is served to visitors. Its worker and installed app scope are limited to `/app/`. Everything committed here remains visible on GitHub, and a local web server started at the repository root may serve it. Use no credentials or private submissions.

Keep the website's root package, lockfile, generator and public files in place. Mobile dependencies have a separate lockfile. The web tests reuse the repository's Playwright and axe installation. The mobile copy of the AIP mark and ridge still follows the [existing media guidelines](../CONTRIBUTING.md#content-and-media). Inter comes from the installed font package. The offline preview includes its licence at `/inter-license.txt`.
