# Security policy

The v0.1.x line receives best-effort security fixes.

## Report a vulnerability

Use GitHub's private vulnerability reporting on the repository, once it is
enabled by the maintainer. If that feature is unavailable, use a private
contact method agreed with the maintainer; do not post secrets or sensitive
data in a public issue. Submit a minimal synthetic reproducer, impact and
affected version. Never test against someone else's data or infrastructure.

## Data handling

The CLI reads two local CSVs and writes reports only on the user's request.
The static demo processes input in browser memory; no API or analytics
endpoint exists. A person who can access your device may still access your
source files or downloaded report. Use trusted devices, serve the demo
through trusted HTTPS or localhost, and clear the input when done.

CSV content is untrusted. The tool has parsing limits and formula-safe
reporting, but this is not a complete security assessment, accounting audit,
or guarantee that another spreadsheet tool handles every data value safely.
Report reproducible errors rather than sharing real ledger records.
