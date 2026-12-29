# Publication and evidence policy

AIP publishes what a source supports. A missing fact stays out. The [source register](research-sources.md) records the scope of each reference. Anyone can propose a correction. A public submission, a Google result, a social profile or an issue label alone cannot establish a fact.

## Minimum evidence

| Claim | Evidence required before publication | Limit |
| --- | --- | --- |
| School identity | A government or public authority record matching the institute and location, plus the institute’s own programme | No inference of accreditation, endorsement or staff credentials |
| Dates, fees, entry requirements | A first-party notice for the exact year, batch, location and participant category | Omit disputed values. A scheduled date does not prove operation or availability |
| Course recognition | Direct confirmation from the recognising body for that programme, level, jurisdiction and validity period | Withhold until a dedicated review process exists |
| Guide or instructor qualification | Consent and direct issuer confirmation of identity, award, discipline, level, status, expiry and scope. Check local permission separately | No named individual credentials or guide directory in this release. This also applies to founders |
| Destination or facility | District, government tourism or operator publication naming the place and the specific service | No assumption that a lift, road, school, rental or slope is open |
| Emergency, weather and avalanche information | Responsible authority, coverage, dates and qualified local review for safety wording | Link to original publications. Never infer a rating, clear a route or promise a response |
| Academy lesson | Original publisher, correct lesson, duration, source and scope | Viewing and quizzes cannot award credentials |
| Founder statements, finances and plans | Attribute personal accounts. Require owner evidence for partnerships, operations, support links and financial reports | Keep proposals distinct from services and omit unresolved claims |

## Review a change

1. Open the specific publication. Record its publisher, URL, relevant table or section, date, affected fields and limits in the PR. Cross-check official identity independently. Keep certificates, private emails, IDs, phone numbers and consent evidence out of Git and public comments.
2. When sources disagree, remove the affected amount or assertion. If identity or safety is disputed, withhold the whole listing. Request clarification from the issuer through a private channel. A correction that removes a claim takes priority over any planned addition.
3. Edit [guide records](../content/guide.mjs) with explicit source keys and the real per-record review date. For new issuers or destinations, update the evidence requirements in [the validator](../tools/evidence.mjs) in the same PR. A new credential type requires a separate governance decision. Never introduce it through biography copy, testimonials or metadata.
4. Run `npm run build`, inspect the generated diff and run `npm run review:content`. Changed public text, metadata and link destinations produce a candidate digest. Only after checking the evidence, record the date, basis and matching digest for each affected page in [the review register](../content/page-reviews.json). Explain any changed source and any remaining human checks in the PR. Do not refresh untouched records.
5. Run `npm run qc` and `npm run check:history`. Ask the [appropriate reviewer](governance.md) to inspect the original evidence, wording and any altered rules before release. AIP requires qualified local review for safety content. A green build cannot substitute for that review.
6. After release, check the public page and source links on a local connection. Respond to a reported withdrawal, correction or disruption immediately. Remove the claim first if confirmation is unavailable.

## Review intervals and limits

The site check rejects missing, future, invalid and overdue reviews. Recheck notices before seven days, training programmes and locations listing courses before 30 days, and other destinations and Academy videos before 90 days. Use India time. Recheck weather and emergency links weekly in season, after disruptions and on release day. Recheck all facts before winter. Remove outdated records if they cannot be checked again.

The required quality job runs this check on a push or pull request. It does not run on a schedule. A deployed static page remains visible until another merge. Browser JavaScript drops notices due for review from homepage highlights and marks them for rechecking in the full calendar. Without JavaScript, the static page shows the source date and published schedule.

The page digest detects changes to generated copy and selected attributes. It cannot authenticate a source, confirm a qualification, detect a remote page changing in place, review arbitrary JavaScript or prove that someone reviewed the change. Administrators must check proposed updates to the register and validation code against original evidence. Never treat a matching digest as a verification badge.
