# Design and limits

The reconciliation key is the pair (reference, currency), not the
reference alone. Compare unambiguous entries with integer arithmetic;
report missing records and difference as actual less expected. If either
side has multiple entries under the key, mark it ambiguous and leave
amounts/difference unresolved rather than silently summing. Per-currency
totals include resolved groups only and state the number of unresolved
groups; the totals must not be combined into a cross-currency grand total.

Both user interfaces use the same core module. The UI loads data into
browser memory and uses text-only DOM rendering; there is no server-side
data handling, external library, tracking, or third-party CDN. The CSV
report is a convenience for review; it protects spreadsheet cells from
formula interpretation, but the user should still inspect untrusted
exports in a safe application.

The initial release is narrow on purpose. It is not a CRM, payment
processor, bank integration, accounting system, fraud detector, or
financial advice tool. It cannot infer partial settlement/refund semantics,
fuzzy matches, fee schedules, or FX conversion. Do not treat a matching
record as proof of a genuine transaction.

## Provenance

The implementation is newly written to a generic functional specification
inspired by common reconciliation challenges. No existing commercial
CRM, courier or automation source, proprietary rules, logos, user records,
secrets, or deployment settings are part of this candidate. Fixtures are
fictional. Any addition from another source must have its provenance and
license checked before merging.
