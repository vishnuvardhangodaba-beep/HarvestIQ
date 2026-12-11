# Dataset inventory

- `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv`: 7,258 rows; documented coverage 2021-01-01–2026-12-07. Price unit is unverified; conflicting duplicate keys and suspicious values require review. See `historical-dataset-validation-report.md`.
- `data/raw/agmarknet_market_prices.csv`: 12,445 rows from 2026-12-08 only (10 Telangana tomato rows according to the existing audit); a one-day snapshot cannot support time-series validation.
- `data/processed/`: existing aggregate tables and a small processed Telangana sample. These are not forecast-ready training labels.
- `data/manifest.template.json`: provenance template.

The preparation script preserves original source text, records quality flags, and refuses to overwrite existing output unless explicitly allowed. Never infer price units from numeric plausibility; confirm source metadata first. Existing CSVs were not altered for this implementation.
