# AIP Mobile · Android and iPhone

**v0.1 · Fictional trip prototype.** Expo and React Native share the Android, iPhone and browser interface. The [website](../README.md) runs independently. This demo uses invented areas, a simulated clock and sample snow and lift information. Never use it for navigation, safety decisions or emergency calls.

[Development stages](docs/roadmap.md) · [Data sources](src/data/README.md) · [Device tests](tests/README.md) · [Prototype issue #49](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/49)

## Try the offline preview

Use Node 22.22.2 or later in the 22.x series and npm. From the repository root run the following commands in one terminal.

```sh
cd mobile
npm ci --ignore-scripts --no-audit
npm run build:web
npm run preview
```

Open [the local preview](http://127.0.0.1:4175/) on the same computer. The server binds to the loopback address and serves only the mobile export. Use a dedicated origin for this demo because the service worker caches the full app at the origin root. Stop with Ctrl+C.

1. Start at Example Ridge. Compare 82 cm on the ground with 0 cm of fresh snow. Open the longer history to see what happens when a reading is missing.
2. Filter the fictional map by grade, switch to the list, or use Explore to try Cedar Bowl and the Learn question. Both example areas share one diagram.
3. In Saved, wait for **Preview ready offline**. Edit the meeting point, tick an item and save. Go offline, close the tab and open the same URL again. The browser can remove cached data under storage pressure.
4. On Today, select **Test expiry at 09:05**. Check the lift and forecast. Open Help and simulate a dial action. No phone, messaging or GPS APIs are used.
5. Delete the trip in Saved. This removes the local record. Clear the preview's site data in the browser to remove its cached app files too.

[Today](docs/previews/Today.png) · [Map](docs/previews/Map.png) · [Explore](docs/previews/Explore.png) · [Saved](docs/previews/Saved.png) · [Help](docs/previews/Help.png)

## Native development and release

Run `npm start` inside `mobile/` for the Expo development server, or `npm run web` for browser development. Offline cold starts in the browser require the export above. Use compatible releases of Expo Go and the Expo SDK. [Expo’s device instructions](https://docs.expo.dev/get-started/start-developing/) cover the QR code and matching Expo account sign-in for physical iPhones. An Expo Go session depends on the development server. Verify offline cold starts in a standalone build on both platforms before a pilot.

`npm run build:native` exports Android and iOS JavaScript bundles and assets under `build/native/`. Signing, device builds, distribution and store accounts are separate later steps. No AWS service, API key or paid account is required for the local browser tests. See [Apple membership](https://developer.apple.com/programs/whats-included/) and [Play Console registration](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en) before release.

## Source layout

| Area | Folder | First task |
| --- | --- | --- |
| Navigation | [src/app](src/app/) | Four tabs with a persistent Help action. Keep screen logic in the feature folders. |
| Today | [src/features/today](src/features/today/) | Compare snow on the ground, recent snowfall, forecast and remaining daylight. |
| Map | [src/features/map](src/features/map/) | Switch between an area map and a list of facilities with the same filters. |
| Explore | [src/features/explore](src/features/explore/) | Choose a destination, open its sources and reach Learn. |
| Saved | [src/features/saved](src/features/saved/) | Save, refresh or delete one trip, including a checklist and meeting point. |
| Help | [src/features/help](src/features/help/) | Show reviewed emergency contacts offline. Simulate calls in all tests. |
| Shared controls | [src/ui](src/ui/) | Use large touch targets and readable text labels for state, time and source. |
| Data and storage | [src/data](src/data/) | Validate incoming data and expire time-sensitive information. |
| Media | [assets](assets/) | Keep approved mobile assets with attribution and reuse rights. |
| Testing | [tests](tests/) | Run the same fictional trip on both platforms. |

## Start contributing

1. Read [the stages](docs/roadmap.md) and the [issue guide](../docs/issue-management.md). Start with the offline comparison in [#28](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/28).
2. Use [fictional scenarios](tests/fixtures/README.md) until the relevant source, permission and local review are in place. Keep personal details, device logs and precise tracks out of Git.
3. Follow [the contributor workflow](../CONTRIBUTING.md) from the repository root. Include the stage, devices tested and remaining gaps in the PR. Update the stage only when the evidence is available.

## Website boundary

GitHub Pages excludes `mobile/`. Everything committed here remains visible on GitHub, and a local web server started at the repository root may serve it. Use no credentials or private submissions.

Keep the website's root package, lockfile, generator and public files in place. Mobile dependencies have a separate lockfile. The web tests reuse the repository's Playwright and axe installation. The mobile copy of the AIP mark and ridge still follows the [existing media guidelines](../CONTRIBUTING.md#content-and-media). Inter comes from the installed font package. The offline preview includes its licence at `/inter-license.txt`.
