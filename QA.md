# Verification record — 25 December 2026

**Verification scope:** local v0.1.0 test record (before public release).

## Executed checks

- Node 24.24.0: `npm test`, 10/10 automated tests passed.
- Actual CLI invocation with fictional ledgers: 7 groups, 3 matched,
  1 mismatch, 1 missing actual, 1 missing expected, 1 ambiguous.
  Exit code 1 correctly indicates discrepancies. Currency totals verified
  separately; unresolved group excluded.
- Chromium 158, local static web server: desktop 1440×1100 and mobile
  390×844 tested. Checked initial values/counters, currency totals, exception
  filter, CSV download, input clearing, malformed-precision validation,
  example reload, file inputs, safe text rendering of HTML-like reference,
  no page errors and no document-level mobile overflow.
- Desktop/mobile screenshots captured using synthetic data.
- Fixed a visible note label layout issue and reran browser checks.
- Owner-only preview deployed successfully. Remote page requires owner sign-in;
  authenticated browser interactions were not independently rerun on the
  hosted URL. Local source/browser test is the verified functional evidence.
- No private source, business data, API keys, credentials or old Git history
  included. Rights holder approved MIT licensing after this QA pass.

## Reproduce the optional visual QA

Run the Node test command without dependencies. For browser-only QA,
install Python Playwright and its supported Chromium browser in a separate
testing environment, then run:

```sh
python browser-qa.py
```

Optional `CHROMIUM_EXECUTABLE` environment variable selects an available local
Chromium binary. Screenshots are regenerated in the repository root; the temporary CSV is
written into a new temp directory. The tool itself has no browser-test
dependency at runtime.

## Remaining pre-release checks

Verify GitHub release metadata and
public CI runs for all supported Node versions, public demo access and
end-to-end interactions after publishing. No production accounting system
or third-party bank/payment integration was tested. No real user/adoption
claims are made. This is not a penetration test or financial audit.
