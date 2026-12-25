# Contributing

Thank you for considering a contribution to OpsReconcile.

- Open a reproducible issue with a minimal fictional CSV pair, Node/browser
  version, expected behavior and actual behavior. **Do not attach real
  ledger records**, credentials, client names, or production exports.
- For fixes, add a regression test and run `npm test`.
- Keep interfaces small, deterministic and dependency-light. Discuss larger
  changes (additional decimal scales, partial payouts, matching algorithms)
  in an issue before implementation.
- Use separate currency totals; never silently guess an ambiguous match.
- Make one focused pull request. Explain the motivation, tradeoffs, and tests.
- Submit only material you have the right to contribute under the repository's
  approved license. No client or employer code without permission.
- Maintainers will triage new issues and review tests/behavior before merge.
  Response time is best-effort, not a service-level agreement.

Please report security issues privately using the instructions in SECURITY.md.
