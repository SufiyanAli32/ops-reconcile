# Installation and local use

## Requirements

Node.js 20 or newer (22/24 recommended). No runtime packages, database,
API keys, or account are required. The browser demo uses standard modern
browser APIs. No production service is connected.

1. Download or clone the repository from GitHub.
2. In a terminal, change to its root directory.
3. Run `npm test` to verify the test suite.
4. Run the CLI on the two fictional examples, following the README.

For the browser demo, serve the repository from localhost:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ and select **Load fictional example**.
The static page can be served by any static web server; it needs no
backend. For a public demo, publish only the rights-cleared source and
fictional fixtures. Never upload operational CSVs, backups, or production
configuration. Source files are read by the browser; local input is held
in memory and no submission endpoint exists.

## Prepare your CSV

Both ledgers require exactly the same three column names:
`reference,currency,amount`. The order may differ. Use UTF-8, standard
CSV quoting, a unique reference per currency on each side, and a decimal
amount using a dot. Duplicate groups are reported as ambiguous. The tool
uses a fixed precision of two decimal places and is independent of any
particular currency's official minor units; convert or normalize your
source data first if it uses another precision. No FX conversion is made.

Amounts represent supplied ledger amounts, not confirmed external payments.
Review exceptions against your authoritative records before editing
accounting or operational data.
