# OpsReconcile

**A small, offline-first comparison tool for expected and actual CSV ledgers.**

OpsReconcile helps operations teams review mismatched, missing and ambiguous
records using exact amount comparison. It is not a payment verifier or a
replacement for your accounting system.

**Status:** v0.1.0 initial release. MIT licensed; no verified external adoption is claimed.

![Interactive reconciliation demo](demo-desktop.png)

## Quick start

Node.js 20+; no third-party runtime dependencies. From the repository root:

```sh
npm test
node ops-reconcile.mjs --format json expected.csv actual.csv
```

The included synthetic example intentionally contains discrepancies, so the
CLI returns exit status **1**. Use CSV output for spreadsheet review:

```sh
node ops-reconcile.mjs --format csv expected.csv actual.csv > report.csv
```

Use a new output filename; shell redirection can overwrite an existing file.
In PowerShell, consider explicitly writing UTF-8 if needed. JSON is
the preferred exact interchange format.

### CLI exit status

| Code | Meaning |
|---:|---|
| 0 | All groups match (including zero data groups) |
| 1 | At least one missing, mismatched, or ambiguous group |
| 2 | Invalid input, format, or usage |

### Input contract

Both UTF-8 CSVs have exactly three case-sensitive headers (order arbitrary):

```csv
reference,currency,amount
DEMO-001,USD,100.00
DEMO-002,CAD,12.50
```

- Reference must be nonempty, case-sensitive, at most 256 characters, with
  no leading/trailing whitespace or control characters.
- Currency is three uppercase ASCII letters; no currency registry or FX
  conversion is applied.
- Amounts are decimal strings with up to 18 digits before and two after
  the dot; a leading minus records a signed credit. No thousands
  separators, exponent notation, excessive precision, or leading plus.
- Fixed two-decimal precision is a ledger format policy, not an assertion
  about every currency's legal/accounting minor units.
- Input limit: 16 MiB per CLI file, 100,000 data records; browser file
  picker limit 5 MiB. UTF-8 and CSV syntax are validated; no silent truncation.

### Findings

- `matched`: one matching reference/currency record on each side.
- `mismatch`: both records exist but amounts differ.
- `missing_actual` / `missing_expected`: record exists on only one side.
- `ambiguous`: duplicates on either side; do not automatically select or
  aggregate them.

The difference is **actual − expected**. Monetary totals are separate by
currency and exclude all ambiguous groups. A missing side contributes zero
to totals; the row's missing value remains null. Duplicate groups are
counted but unresolved, even when their amounts happen to be equal.
Amounts are computed using BigInt and returned as exact decimal strings.

## Browser demo

For local testing (no account or upload needed):

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/`. The two CSV inputs are compared
in memory using the same core as the CLI. Use fictional data when evaluating
on shared devices. The demo is available from the public repository; see the project website or repository Pages deployment when enabled.

## Library API

```js
import { reconcile, reportCSV } from './reconcile.mjs';

const result = reconcile(
  'reference,currency,amount\nA,USD,12.50',
  'reference,currency,amount\nA,USD,12.49'
);
console.log(result.rows[0].difference); // "-0.01"
console.log(reportCSV(result));
```

`parseCSV(text)` is also available. `reconcile()` returns `{rows, summary,
totals}`; row fields include reference, currency, status, expected, actual,
difference, expectedCount and actualCount. A missing value is null; an
ambiguous row has null amounts/difference. CSV output contains the
reference-level rows and mitigates formula injection by escaping
formula-like text; spreadsheet re-saving can undermine escaping.

## Documentation & community

- [Installation](INSTALLATION.md)
- [Design, data semantics and limitations](DESIGN.md)
- [Contribution guide](CONTRIBUTING.md)
- [Security](SECURITY.md)
- [Change log](CHANGELOG.md)

When the repository is released, please share reproducible feedback using
fictional input only. Authentic contributions, fixes and issues are welcome.
The included CI workflow tests Node 20, 22, and 24. Check Actions for actual run results.

## License

MIT. See [LICENSE](LICENSE).
