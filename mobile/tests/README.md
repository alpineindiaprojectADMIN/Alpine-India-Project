# Mobile pilot test plan

**v0.1 · Browser checks available. Physical device tests pending.** Run the [fictional trip](fixtures/README.md) on a budget Android phone and an iPhone. Compare an installed web prototype with a native build on the same device. Test Help through a simulated dialler and share sheet. Never place an emergency test call.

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

The unit tests cover missing snow readings, expiry and record validation. Chromium tests cover an offline tab restart, simulated Help, switching trips, deletion, a narrow layout, accessibility and blocked storage. They use a separate loopback server on port 4176. A successful native export verifies bundling only.

## Device work still open

The demo bundles its content with the app, stores one trip and shows a lesson note. Downloadable area packs, background reminders, Hindi labels, real maps and operational sources remain future work. The checklist below includes those future pilot criteria.

| Check | Expected result |
| --- | --- |
| First launch | Choose an area and reach Help from each tab with location denied and no account. |
| Prepare on Wi-Fi | Review pack size, save one trip and see download time and source dates. Interrupt a refresh and verify the previous valid pack remains usable. |
| Cold start in airplane mode | Force-close and reopen. Show the offline state, meeting point, checklist and cached facility list. Explain which actions need connectivity. |
| Expiry | Advance the test clock while open and while suspended. Confirm expired notices disappear from current views and missing values stay unknown. |
| Accessibility | Check large text, screen reader labels, one-handed use, strong sunlight, gloves and Hindi and English labels. Test list alternatives for every map action. |
| Storage and battery | Compare launch time, saved size and battery change over the same session. Simulate storage eviction, recover without a crash and explain how to download again. |
| Delete | Remove the saved trip and clear all local data. Restart offline and confirm no notes, reminders or cached trip remain. |

Record the build, device class, OS version, test duration, results and limitations. Assign an owner to each unresolved failure. Use synthetic data and keep identifying logs and screenshots out of Git.

Stop beta distribution if testers interpret an absent warning as an all-clear, mistake an expired lift notice for current status or believe AIP received a request for rescue.
