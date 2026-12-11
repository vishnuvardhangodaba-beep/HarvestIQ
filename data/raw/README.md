# Raw AGMARKNET data

The CSVs below are source copies. Do not edit or overwrite them. The preparation and forecast code reads them without writing back.

| File | Contents | Use |
|---|---|---|
| `agmarknet_market_prices.csv` | National snapshot, 12,445 rows, one arrival date (2026-12-08) | Ingestion and single-date descriptive checks; not a time series. |
| `telangana_hyderabad_tomato_historical_2021_2026.csv` | 7,258 Telangana/Hyderabad Tomato rows, 2021-01-01 through 2026-12-07 | Historical analysis. The exact price unit remains unverified and four repeated keys have conflicting values across the full dataset; see `docs/historical-dataset-validation-report.md`. |

Both files refer to the official [Variety-wise Daily Market Prices Data of Commodity](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity), but the historical file is a filtered copy supplied separately from the one-day national snapshot. Their coverage and provenance are not interchangeable.

The complete official export and explicit source-unit evidence are still needed for a fully validated forecasting dataset. Do not infer units, merge ambiguous market labels, or fill unreported dates. The preparation script requires `--download-date YYYY-MM-DD`; pass `--input` explicitly when multiple CSVs exist in this directory. It does not create substitute records.
