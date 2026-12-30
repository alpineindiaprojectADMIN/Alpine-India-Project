# Weather notifications · v0.3

[App setup](../README.md) · [Forecast checks](../src/data/README.md) · [Service code](worker.mjs) · [Push controls](../src/data/push.ts)

The app compares a valid forecast with personal thresholds on the device. Background delivery is a separate opt-in for the published web app. AIP does not send avalanche warnings, verify piste conditions or provide emergency coverage.

```mermaid
flowchart LR
    A[Phone] -->|Opt in| B[Alerts Worker]
    B -->|Subscription and rules| C[(Private D1)]
    D[Open-Meteo] -->|Resort forecast| B
    B -->|Encrypted message| E[Browser push service]
    E --> A
```

## Delivery

- Choose a resort and one height. Past snowfall and forecast snowfall use separate 24-hour windows. Gust and low-temperature alerts use the next 24 hours. Thresholds are inclusive. Missing hours, an unavailable upper series and expired forecasts cannot trigger those alerts.
- The morning hour uses India time. Every two minutes the Worker rotates between the three resorts, processing up to five subscriptions at a time. Each subscription is checked once per half-hour window. The Worker reuses a validated forecast summary per resort until it expires. An empty resort needs no forecast. Checks can be delayed or missed.
- A six-hour cooldown applies across threshold alerts for one subscription. The optional morning summary runs once during its selected hour. If both are due, one morning message covers both. Expired messages display a refresh prompt. Opening a message selects its resort.
- Enrolment requires a user gesture in a [supported browser](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/subscribe). On [iPhone](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), use the Home Screen app. Foreground alerts and saved copies remain available without push permission. Unsigned native exports have no background delivery.

## Privacy and operation

The alert service has a dedicated database, separate from aggregate beta counts. Treat endpoints and browser keys as private. D1 stores these, a digest of the random device management secret, the resort and rules, expiry, last check and delivery markers. The device keeps the management secret. The Worker accepts fixed notification formats and selected push providers only. Origin checks limit browser access. The public endpoint can still receive fabricated requests. Monitor capacity and suspend enrolment if abused. Avoid logging requests or exporting subscriber records.

**Remove phone alerts** unsubscribes locally and requests deletion. Retry if offline. Clearing browser storage outside AIP can lose the management secret. Expired subscriptions are removed on the next scheduled run after 90 days from the last save. A 404 or 410 from a push provider removes the endpoint. A provider may still deliver an already queued notification. Changing in-app settings requires explicit confirmation to update the phone.

The beta targets zero incremental spend. The limit is 20 devices per resort, one resort per browser subscription. Free quotas are shared with other workloads and are not a delivery guarantee. Monitor [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [D1](https://developers.cloudflare.com/d1/platform/pricing/) and [Open-Meteo terms](https://open-meteo.com/en/terms). Include direct client requests in API planning. Large forecast windows and multiple locations can count as multiple calls. Keep paid upgrades disabled. Review capacity and use terms before expansion.

### Maintainer release

1. Use the mobile lockfile. The Worker uses the pinned Web Crypto push builder as a deployment dependency. It is excluded from the Pages runtime. Run the unit, browser and root checks. CI never receives cloud credentials.
2. With approval, deploy the [Worker template](wrangler.jsonc) via Wrangler using a private configuration outside Git. Bind DB to the dedicated D1 instance and initialise the exported schema. Keep the P-256 signing key as the private JWK secret VAPID. Preserve the same key on upgrades. A key change requires re-enrolment. No secrets belong in the export.
3. Confirm invocation logs and preview URLs are off, the schedule is present, invalid origins fail and only the public key is returned by GET /key. Test payloads with synthetic subscriptions and intercepted requests. Never send test messages to real subscribers.
4. Deploy the backward-compatible version allowlist in the separate metrics service before the Pages release. Rebuild the Pages export and verify app scope and offline reopening.
5. If delivery needs to stop, pause the alerts schedule and keep removal available. Arrange expiry cleanup while paused. Roll back the reviewed app and Worker versions together. Preserve subscription removal until the last record expires.

## Remaining device tests

On consenting test devices verify Android Chrome and an iPhone Home Screen launch, scroll gestures, permission refusal, lock-screen delivery, local time differences, reconnect, removal and a morning report. Compare the displayed resort and model hour with the requested ones. Verify CPU time and delivery under a full scheduled batch before increasing the cap. Browser simulations do not establish delivery on physical devices.
