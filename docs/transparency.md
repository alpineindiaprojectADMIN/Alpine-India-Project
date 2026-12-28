# Funding and reporting

[Public explanation](../transparency.html) · [Decision process](governance.md)

## Support button

The header opens [Supporting AIP](../transparency.html#support). On 28 December 2026, the owner confirmed the Buy Me a Coffee address. The provider still returned HTTP 404 after redirecting to the lowercase path. The button stays disabled and visitors can follow “Other ways to help” to the community page.

Before enabling payments, open the profile while signed out and confirm it identifies Alpine India Project. Set `supportVerified` to `true` in [site configuration](../content/site.mjs), run `npm run build` and `npm run qc`, then review the generated page in a pull request. The enabled button links directly to the provider. AIP embeds no checkout or tracking scripts.

## Funding records

Keep self-funding, optional support and possible commercial services distinct. Verify the legal operator before making a tax or charity statement. Do not infer tax relief from an open software licence. Check local professional advice before introducing paid activities. Document who takes payment, who delivers, terms, relationships and separate accounts. Do not suggest money goes to another venture or to an athlete without evidence.

For each reporting period keep evidence privately. Prepare the following public summary for owner review. Unknown amounts must stay unknown.

| Field | What to report |
| --- | --- |
| Period and scope | Dates, currency, entity and activity covered |
| Income | Verified totals by category, distinguishing personal contributions and other sources |
| Expenditure | Aggregate operating, programme, professional and transaction costs |
| Reconciliation | Opening and closing balances, commitments, adjustments and limitations |
| Progress | Work delivered, delays and any conflicts or related parties |
| Review | Publication date, review method and correction history |

After approval add a plain summary as a period and text pair in the reports array in [site configuration](../content/site.mjs). No names, invoices, account identifiers or raw receipts. Rebuild and review. The current preview contains no financial totals.
