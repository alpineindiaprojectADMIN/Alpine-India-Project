# Snowpack private pilot

In **Profile**, open **Google sign-in & Snowpack account**. The system browser opens the [account service](https://aip-snowpack.alpine-india-project.workers.dev/). Sign in with Google to create or reopen an account, then choose a nickname, sport and home resort. Anyone can continue using AIP as a guest. The existing local profile, weather alerts and usage preferences stay separate.

## Ride with a friend

1. Choose **Add a friend**. Send a one-time code to one person in a private chat. Only the newest code works. It expires after 15 minutes.
2. Your friend enters the code and sends a request. Check their nickname privately before accepting. Nicknames can repeat. Pending requests expire after 24 hours.
3. Each accepted connection has its own controls. A wave remains visible for 30 minutes. Use **Refresh Snowpack** to check replies. There is no background notification.
4. To check in, open **Share a resort** for that friend, select an area and confirm the named recipient. The other person sees only your manually selected resort. If you both share the same resort with each other, both screens indicate a match. No GPS, distance, precise position, tracking or navigation.
5. Stop sharing with one person or everyone. A check-in ends at 18:00 India time. The service rejects new check-ins after that cutoff until midnight. Each request reads current permissions and expiry. A page already open may show an earlier snapshot for up to five minutes. Sharing cannot recall a screenshot.
6. Remove or block a friend under **Manage connection**. Use the [private community contact](https://alpineindiaproject.com/community.html) to report a concern. Keep identifying details and codes out of public issues.

## Architecture and limits

```mermaid
flowchart LR
    A[Profile] -->|Open browser| B[Snowpack Worker]
    B -->|After consent| C[Google sign-in]
    C -->|Signed identity| B
    B --> D[(Private D1)]
```

The Worker serves a small account page. No Google SDK or account credentials enter the mobile export. The sign-in page loads Google Identity Services only after consent and the private access check. The server validates the token with jose and Google's public keys. It checks issuer, client ID, signature, age, expiry and a server-issued browser challenge. It derives a stable identifier from the Google subject and discards the token and Google profile fields. Treat that identifier as personal data. The server stores a digest of the session credential. The browser uses a seven-day Secure, HttpOnly, host-only cookie. Account writes require a matching origin and a session-bound form value. Browser responses prohibit storage, embedding and geolocation. Cloudflare processes network requests.

D1 stores account preferences, connections, blocks and temporary signals. Scheduled cleanup runs every 15 minutes. Expired records are filtered on reads even if cleanup is late. Sign out everywhere to invalidate sessions, cancel outstanding codes and withdraw outgoing signals. Account deletion removes active records and related connections through cascading foreign keys. Cloudflare recovery copies may remain for the provider's recovery window. Clearing guest data has no effect on the online account.

## Maintainer checklist

- Use the pinned mobile packages. Run the mobile unit and browser suites, then the repository quality checks. The tests use generated local identities and an in-memory SQLite database.
- Use a private copy of [wrangler.jsonc](wrangler.jsonc) with a dedicated D1 database. Apply the exported schema in [data.mjs](data.mjs) before deployment. Do not reuse analytics or push storage. Keep invocation logs and preview URLs disabled. Monitor free allowances before increasing the pilot size.
- In [Google Auth Platform](https://console.cloud.google.com/auth/clients), use External, Testing and a Web application client. The sole JavaScript origin for this deployment is `https://aip-snowpack.alpine-india-project.workers.dev`. The JavaScript callback needs no redirect URI or OAuth client secret. See [Google setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [token verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) and [audience exceptions](https://support.google.com/cloud/answer/15549945).
- Configure GOOGLE_CLIENT_ID and a strong private PILOT_CODE outside Git. Keep ACCESS set to pilot. Missing configuration fails closed. Pilot codes grant access to sign-in only. Never post a code or a real account screenshot in GitHub. Rotating the code does not end existing sessions.
- Review real Google sign-in and sign-out, deletion, blocking, privacy text, large type and the browser return link on Android and iPhone with consenting testers. Test both matching and different resorts. Verify stale screens after withdrawal and expiry. Recheck the [free D1 limits](https://developers.cloudflare.com/d1/platform/pricing/).
- Before wider access, require separate owner approval, abuse and privacy review, operational rate limits, support for reports, age and consent review, and testing under load. To pause access set ACCESS to closed. Preserve cleanup and a private deletion path. Never use check-ins to establish safety or rescue coverage.
