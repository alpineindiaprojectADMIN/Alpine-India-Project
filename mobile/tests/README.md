# Mobile pilot test plan

**v0.1 · Physical device tests pending.** Run the [forecast scenario](fixtures/README.md) on a budget Android phone and an iPhone. Compare the web preview and native app. Simulate Help and cancel sharing without sending messages.

## Automated checks

Install the website's pinned dependencies and Chromium using [the setup guide](../../CONTRIBUTING.md#preview-and-test). Inside `mobile/` run `npm ci --ignore-scripts --no-audit`, then run the following.

```sh
npm run typecheck
npm test
npm run build:web
npm run test:web
npm run build:native
```

[Mobile prototype CI](../../.github/workflows/mobile-prototype.yml) runs these checks on pull requests that touch the mobile workspace or its workflow. This job has read access only. It does not sign, upload or distribute builds.

Unit tests cover time windows, missing values and data validation. Browser tests cover an upgrade with an older cached tab, altitude switching, offline restart, simulated Help, switching resorts, sharing, storage failures, narrow screens and accessibility. They use a loopback server on port 4176. A successful native export verifies bundling only.

## Device work still open

Use a clean installation for each run. Keep the device in another time zone for one run to check India dates.

| Check | Expected result |
| --- | --- |
| First launch | Choose an area and reach Help from each tab with location denied and no account. |
| Prepare on Wi-Fi | Favourite a resort, load both heights and expand the last day. Check the daily bars against the two-hour totals, then confirm the same altitude on Map. Preview a dated invitation and cancel. |
| Cold start in airplane mode | Force-close and reopen. Check favourites, maps and the list. Confirm a forecast requires connectivity. |
| Expiry | Advance the clock while open and suspended. Expired reports disappear and missing values stay unknown. |
| Mountain maps | Check both layers offline. Pinch, drag and select features in portrait and landscape. Try location denied, outside coverage and one-time marker removal. Do not collect tester locations. For My location, confirm no GPS or location data in requests, storage or analytics. |
| Accessibility | Check large text, screen reader labels, one-handed use, strong sunlight, gloves and Hindi and English labels. Test list alternatives for every map action. |
| Storage and battery | Compare launch time, storage and battery change over the same session. Simulate storage eviction and recover without a crash. |
| Delete | Clear local data and restart. Confirm no favourites or earlier trip notes remain. |

Record the build, device class, OS version, test duration, results and limitations. Assign an owner to each unresolved failure. Use synthetic data and keep identifying logs and screenshots out of Git.

Stop beta distribution if testers interpret an absent warning as an all-clear, mistake an expired lift notice for current status or believe AIP received a request for rescue.

## Profile and Snowpack checks

The browser suite covers profile editing, clearing, offline restart, keyboard use, layout from 320 to 1280 px and the exact share payload with a simulated share sheet. Verify the real keyboard and share sheet on both platforms with a fictional nickname. Cancel without sending. Check large text, private browsing, cold startup, scroll smoothness and the external district and operator links on a local connection. Physical device checks and in-person ticket confirmation remain open.

The account tests use generated identities, simulated Firebase responses and a temporary local database. Check consent, verification, explicit linking, replay rejection, session expiry, guest imports, reopening Snowpack and sign-out across devices. Before widening the pilot, test real email delivery, reset links, deletion and device return on installed Safari and Chrome web apps. Make sure a cancelled or expired sign-in leaves guest data unchanged. Use consenting testers and keep credentials out of test output.

### Returning from Snowpack on iPhone

The installable app keeps its header and tabs in a fixed viewport. Each screen scrolls inside it. The account test simulates a 44 px outer page shift during a cancelled handoff, then opens Snowpack and checks the return in portrait and landscape. Run it in WebKit with `npm run test:web -- --browser=webkit account.spec.mjs` after installing the matching Playwright browser and running `npm run build:pages` in `mobile/`.

On a physical iPhone, launch AIP from the Home Screen. Scroll Profile, open Snowpack, dismiss the browser and check all four tabs. Repeat using **Back to AIP**, then rotate and switch apps. Check that the menu stays above the home indicator with no new gap and that Profile and the map still respond to touch. Browser automation cannot reproduce the iOS browser sheet itself.

## District notices and Snowpack

Use synthetic accounts and simulated positions. Keep real locations, test codes and private reports out of logs and screenshots.

- On Forecast, verify the panel makes no request until opened. Check all three districts, the original source and India time. Try missing, partial, cancelled, expired and offline records. Get a local safety review before wider use.
- Check private invitations, public discovery inside the pilot, approvals, switching visibility and member removal. Check trip capacity, leaving and cancellation with two accounts. Verify a non-member cannot see a meeting place.
- In Map, check consent before the first position request. Try denial, a stale fix, a point outside the map and a slow network. Check exactly who receives a point. Add a member after sharing and confirm that they receive nothing.
- Check one-time expiry, stopping from both screens, blocking, leaving, session expiry and deletion. Simulate hiding the map during live updates, losing connectivity and returning. The last live point must disappear within two minutes even if withdrawal fails.
- Before broader access, repeat in installed iPhone and Android web apps using simulated positions, including a locked screen, backgrounding and permission changes. Browser tests cannot confirm physical device behaviour. Review privacy, abuse handling and free-tier usage before increasing pilot size.
