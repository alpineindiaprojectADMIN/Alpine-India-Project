# Snowpack private pilot

In the [web app](https://alpineindiaproject.com/app/#profile), choose **Profile → Sign in or create account**. Enter the private pilot code, review the data use and choose Google or email. For a new email login, verify the address from your inbox and return to sign in. Choose **Continue in AIP** on a trusted device. **Open Snowpack** uses that same account.

- **Already use Google?** Keep using the same Google account. To add a password, open **Snowpack → Privacy & account → Add email sign-in**. Create an email login and verify it, then choose **Link verified email** there within ten minutes of signing in with Google. Sign in with Google again if needed. Signing in separately with email first creates a different rider. Matching email addresses never combine accounts.
- **Started with email?** Continue with that method. Use **Reset password** with your email. After changing it, sign in with email again to end older sessions. You can also sign out everywhere directly.
- **Guest mode** works without signing in. Review and save a guest profile into an empty account or add missing favourites explicitly. The originals remain on the device. Alerts, usage choices and the last selected resort stay local. Sync needs a connection.
- **Shared device?** Use **Sign out everywhere** while online before leaving. Clearing device storage alone cannot end other sessions. The app and your browser may have separate storage. If the browser returns to a different window, reopen the original app and refresh.

## Ride with a friend

1. Choose **Add a friend**. Send a one-time code to one person in a private chat. Only the newest code works. It expires after 15 minutes.
2. Your friend enters the code and sends a request. Check their nickname privately before accepting. Nicknames can repeat. Pending requests expire after 24 hours.
3. Each accepted connection has its own controls. A wave remains visible for 30 minutes. Use **Refresh Snowpack** to check replies. There is no background notification.
4. To check in, open **Share a resort** for that friend, select an area and confirm the named recipient. The other person sees only your manually selected resort. If you both share the same resort with each other, both screens indicate a match. This check-in uses no GPS. Map sharing has separate controls.
5. Stop sharing with one person or everyone. A check-in ends at 18:00 India time. The service rejects new check-ins after that cutoff until midnight. Each request reads current permissions and expiry. A page already open may show an earlier snapshot for up to five minutes. Sharing cannot recall a screenshot.
6. Remove or block a friend under **Manage connection**. Use the [private community contact](https://alpineindiaproject.com/community.html) to report a concern. Keep identifying details and codes out of public issues.

## Packs and trips

**Profile → Open Snowpack → Packs & trips** opens the pilot. Use a group nickname. Private packs require a single-use invitation code valid for 15 minutes and admin approval. Public names are visible inside the pilot. An admin can enable direct joining on a public pack before other members join. Changing visibility keeps members, clears outstanding invitations and requests, and restores approval. Requests expire after 24 hours. Each pack has room for 20 riders.

Members see nicknames and ride plans. Choose a public meeting point and India time within the next 90 days. Capacity includes the host. A member can leave a trip, and its host or the pack admin can cancel it. Trips expire one day after the start. Leaving or removal deletes that rider’s hosted trips and reservations. Deleting the pack removes its memberships and trips. Never put contact details, private addresses or routes in a plan.

## Sharing your position

On the signed-in web app, open **Map → Snowpack map**. Check the resort, select up to 19 individual friends or members and confirm the people and duration. Use only people you trust. GPS starts off. Admins cannot switch it on for members. Joining a pack or trip grants no location access.

| Choice | What others can see |
| --- | --- |
| Once | A single point for up to 15 minutes, even after leaving Map |
| Live | The latest point, refreshed about once a minute while the map stays open, for 15 minutes, one hour or until 18:00 IST |

AIP accepts a recent fix within the map bounds with reported accuracy of 200 m or better. D1 holds one point per sender with time, accuracy, resort, expiry and individual grants. Updates replace the last point. Closing the panel, hiding the app or changing tabs ends live updates and attempts to withdraw the point. A live point becomes unavailable after two minutes without an update. All shares end by session expiry. Cleanup runs every 15 minutes. Recovery copies may persist.

Use **Stop GPS sharing** on Map or **Stop all sharing** in Snowpack while online. The latter also ends resort check-ins. Removing a friendship or leaving a pack revokes access based on that link. A new member cannot inherit a grant. Recipients may copy a point or see a stale screen until they refresh. Never rely on this feature for rescue or navigation.

At most 20 people can share simultaneously. The cap limits load but cannot guarantee availability within shared [Worker](https://developers.cloudflare.com/workers/platform/limits/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) allowances. Keep the free plan, watch usage and pause the pilot if necessary.

## Architecture and limits

```mermaid
flowchart LR
    A[Profile and favourites] <-->|Signed requests| B[AIP account service]
    B <-->|Google sign-in| C[Google]
    B <-->|Email sign-in| F[Firebase Auth]
    B --> D[(Private Snowpack D1)]
```

The Worker serves a small account page. The static app contains no provider credentials. The sign-in page loads Google Identity Services only after consent and the private access check. The server validates the token with jose and Google's public keys. It checks issuer, client ID, signature, age, expiry and a server-issued browser challenge. It derives a stable identifier from the Google subject and discards the token and Google profile fields. Treat that identifier as personal data. The server stores a digest of the session credential. The browser uses a seven-day Secure, HttpOnly, host-only cookie. Account writes require a matching origin and a session-bound form value. Browser responses prohibit storage, embedding and geolocation. Cloudflare processes network requests.

The installed web app uses IndexedDB to retain a non-exportable signing key. A top-level form opens the account service. After approval, D1 associates the public key thumbprint with the existing session. Signed requests are bound to the AIP origin, endpoint and operation. A short lifetime and single-use request IDs limit replay. Opening Snowpack restores the browser cookie without extending the session. The app never receives a provider token. The whole website shares the app origin. Review all scripts on that origin before widening access. Expo previews open the account service separately.

For email, the Worker passes credentials to [Firebase Authentication](https://firebase.google.com/docs/auth/web/password-auth). The Worker checks verification through the provider before creating or linking a rider. D1 stores a digest of the provider identifier and a password change marker. The first verified email login after a reset revokes older sessions and outgoing signals. A reset request alone leaves sessions active. Deleting an email-linked account requires its password and removes the Firebase login before the D1 rider. Review incomplete registrations and failed deletions privately, as a Firebase account can exist without a D1 rider.

D1 stores favourites, account preferences, connections, blocks and temporary signals. Scheduled cleanup runs every 15 minutes. Expired records are filtered on reads even if cleanup is late. Sign out everywhere to invalidate sessions, cancel outstanding codes and withdraw outgoing signals. Account deletion removes active records and related connections through cascading foreign keys. Cloudflare recovery copies may remain for the provider's recovery window. Clearing local data removes the key and signs out a connected profile without deleting the account.

## Maintainer checklist

- Use the pinned mobile packages. Run the mobile unit and browser suites, then the repository quality checks. The tests use generated local identities and an in-memory SQLite database.
- Use a private copy of [wrangler.jsonc](wrangler.jsonc) with a dedicated D1 database. Apply the exported schema in [data.mjs](data.mjs) before deployment. Do not reuse analytics or push storage. Keep invocation logs and preview URLs disabled. Monitor free allowances before increasing the pilot size.
- In [Google Auth Platform](https://console.cloud.google.com/auth/clients), use External, Testing and a Web application client. The sole JavaScript origin for this deployment is `https://aip-snowpack.alpine-india-project.workers.dev`. The JavaScript callback needs no redirect URI or OAuth client secret. See [Google setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [token verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) and [audience exceptions](https://support.google.com/cloud/answer/15549945).
- On the existing Firebase Spark project, enable Email/Password only and keep billing off. Set FIREBASE_KEY as a Worker secret from the matching Firebase web app. Without it, the service hides email sign-in. Never include keys, credentials or provider responses in logs. Check [email limits](https://firebase.google.com/docs/auth/limits) before inviting testers.
- Configure GOOGLE_CLIENT_ID and a strong private PILOT_CODE outside Git. Keep ACCESS set to pilot. Missing configuration fails closed. Pilot codes grant access to sign-in only. Never post a code or a real account screenshot in GitHub. Rotating the code does not end existing sessions.
- Review real Google sign-in and sign-out, deletion, blocking, privacy text, large type and the browser return link on Android and iPhone with consenting testers. Test both matching and different resorts. Verify stale screens after withdrawal and expiry. Recheck the [free D1 limits](https://developers.cloudflare.com/d1/platform/pricing/).
- Before wider access, require separate owner approval, abuse and privacy review, operational rate limits, support for reports, age and consent review, and testing under load. To pause access set ACCESS to closed. Preserve cleanup and a private deletion path. Never use check-ins to establish safety or rescue coverage.
