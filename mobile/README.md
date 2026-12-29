# AIP Mobile · Android and iPhone

**Stage 0 · Planning.** This folder contains the development plan, test scenarios and a proposed source layout. There is no installable app or mobile build command yet. The [website](../README.md) runs independently.

[Development stages](docs/roadmap.md) · [Data sources](src/data/README.md) · [Device tests](tests/README.md) · [Prototype issue #49](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/49)

## First trip

A rider prepares on Wi-Fi, saves Gulmarg and reopens the trip with no reception. They can see which information is still current, find a meeting point and reach Help without signing in or sharing their location.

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

Keep the website's root package, lockfile, generator and public files in place. Add mobile dependencies, a separate lockfile, build commands and mobile tests here when the prototype starts. Generate native projects only if the chosen build requires them. Keep the website independent of mobile tooling.
