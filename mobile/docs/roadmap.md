# AIP Mobile development stages

[Folder guide](../README.md) · [Device checks](../tests/README.md) · [Mountain information](../../docs/mountain-day.md)

**v0.4 · Mountain maps.** The [offline terrain and satellite pilot](../cartography/README.md) uses partial community coverage. Local and operator review remain open. v0.2 adds refresh, offline summaries and personal thresholds. v0.3 includes [optional phone alerts](../alerts/README.md) and India-time morning reports. Both stages ship together. Official alerts and public route sharing remain separate proposals. Try the [three-resort preview](https://alpineindiaproject.com/app/) or [build locally](../README.md). Interviews, operator review, physical device comparisons and native distribution remain open.

```mermaid
flowchart LR
    A[Offline research] --> B[Prototype]
    B --> C[Gulmarg pilot]
    C --> D[Android and iPhone beta]
    D --> E[More areas and alerts]
    E --> F[Community and touring]
```

## 0 · Understand offline needs

- [ ] With consent, ask first-time visitors and local riders which information they need when reception drops. Record anonymous findings and limits. See [#28](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/28).
- [ ] Identify a local reviewer for Gulmarg. Check what can be published, stored offline and updated by an operator. Keep missing information explicit.

**Ready when** the critical offline tasks and missing sources are documented. Fictional prototypes can proceed while permissions are pending.

## 1 · Test resort selection and conditions

- [ ] Compare the web and native Expo builds using the [same forecast scenario](../tests/fixtures/README.md). Test the on-demand model feed separately for all three resorts.
- [ ] Test Forecast, Map and Resorts. Check how easily riders find Help, favourites and the Learn question. Compare the layout with the guest tasks in [#49](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/49).
- [ ] Check both model elevations, daily sunshine and snow bars, two-hour details, offline maps, storage loss, large text, private invitation previews and clearing favourites without an account.

**Ready when** testers on a budget Android phone and an iPhone complete the [device checks](../tests/README.md). Record the platform choice, trade-offs and any unresolved accessibility issues.

## 2 · Build the Gulmarg pilot

| Feature | First deliverable | Evidence needed |
| --- | --- | --- |
| Forecast | Snow depth, fresh snow over 24, 48 and 72 hours, most recent snowfall, next 24 hours, seven-day outlook, temperature, wind and visibility. Separate sunrise, sunset, daylight remaining and forecast sunshine. | Check units, area, elevation, missing hours, timestamps and expiry. Label observations and model estimates separately. [#43](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/43) |
| Map and lifts | Show the facility list first. Add a map with operator grades, marked runs, beginner areas, lift status and accessible facilities when cleared. | Operator permission, current season, source date, offline rights and local review. Fall back to the list when the map is unavailable. [#45](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/45) |
| Official warnings | Link to the issuer. Show a danger level only when the original bulletin matches the area, elevation and time window. | Qualified review of coverage, source and expiry. Missing or expired coverage remains unknown. [#44](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/44) |
| Ride together | Prepare a resort and date invitation for a private chat. | Check cancellation and accessibility. Confirm users know where to reply and that AIP stores no guest list. |
| Help | Show verified contacts and a manual landmark option. Offer a location preview only on request, with accuracy, time and an explicit sharing action. | Review with local responders, test denied permissions and simulate the dialler. AIP cannot dispatch help or confirm a connection. [#47](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/47) |

**Ready when** a local reviewer has checked the pilot content, users can tell stale reports from current ones, and Help works without an account or GPS. Omit unapproved layers and contacts.

## 3 · Run a private beta

- [ ] Repeat the pilot for Auli and Solang Valley only as each area's sources are reviewed. Keep the other five website destinations at directory level until their coverage is checked.
- [ ] Run the [device matrix](../tests/README.md) with the selected implementation. Test limited storage, unreliable connections, Hindi and English labels, battery use and accessibility. Coordinate learning resources with [#51](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/51).
- [ ] Review location permissions, data deletion, updates and rollback. Obtain owner approval before distributing a build. Track defects without collecting personal trip records.

**Ready when** both platforms pass the offline checks, safety wording has qualified review and release blockers have an owner. Review a public store release separately.

## 4 · Expand coverage and alerts

Evaluate licensed offline maps, dated webcam images [#46](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/46), operator updates and opt-in weather or disruption alerts [#52](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/52). Show timestamps and remove stale statuses even when notifications fail. Consider optional course accounts [#50](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/50) only if a real learning need emerges.

**Ready when** each proposed feed has a responsible publisher, reuse terms, expiry rules, a fallback and a tested withdrawal process. Review any backend, costs and privacy changes separately.

## 5 · Explore touring and community reports

The local profile supports a home resort and riding preference. Snowpack previews a wave or dated ride invitation for a private chat. Members, presence and delivery are future work.

For a later pilot, start with mutual invitations and voluntary same-resort check-ins. Default to hidden, show who can see a check-in, allow immediate withdrawal and expire it at the end of the riding day. Offer a wave only within an accepted group, with mute, block and reporting. Keep precise coordinates out of group messages. Review identity, consent, abuse handling, retention and costs before enabling accounts or proximity features.

Before adding in-app ride groups, evaluate identity, participant consent, joining and leaving, moderation, reporting and deletion. Keep the private chat option available without an account.

Start with private, user-controlled tracks, GPX import and export, distance and elevation profiles. Keep marked pistes separate from ski touring, splitboarding and backcountry routes. Support filters for activity, local grade, terrain, length, ascent, source and offline availability. Coordinate boundary education with [#48](https://github.com/alpineindiaprojectADMIN/Alpine-India-Project/issues/48).

Before sharing routes or hazard pins, define consent, location privacy, local review, moderation, reporting, expiry and removal. Keep terrain shading, community observations and official avalanche coverage separate. Never turn track popularity, model weather or missing reports into a safety rating.

**Ready when** reviewers can verify the source of every public layer and remove a harmful report promptly. Keep unreviewed routes private. Wearables and any formal rescue integration remain longer-term research.

## Planning estimates

The initial estimate for one experienced full-time developer is a first prototype in week 1, core information in weeks 2–3, maps and offline work in weeks 4–6, and private beta preparation in weeks 6–9. Re-estimate after the device comparison. Operator permissions, specialist review, community moderation and store review have no agreed dates.
