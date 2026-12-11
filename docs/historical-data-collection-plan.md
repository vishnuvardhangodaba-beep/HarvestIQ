# HarvestIQ Historical Market-Price Collection Plan

**Feature:** Tomato market-price forecasting<br>
**Prepared:** 2026-12-08<br>
**Scope:** Collection, validation, combination, and preparation design only. This plan does not download or alter data, import records into MongoDB, or train a model.

## 1. Starting point from the audit

The audited source file, `data/raw/agmarknet_market_prices.csv`, contains 12,445 rows and 10 columns. It is a one-day snapshot for 2026-12-08, with 28 states, 204 commodities, and 1,172 market names. It contains 10 Telangana Tomato rows across 10 markets; Bowenpally is absent from this snapshot. The three price fields were numeric with no missing values, but the CSV has no explicit currency or price-unit field. The full findings are in [market-dataset-audit.md](market-dataset-audit.md).

The downloaded headers are:

```text
State, District, Market, Commodity, Variety, Grade, Arrival_Date,
Min_x0020_Price, Max_x0020_Price, Modal_x0020_Price
```

The encoded price-column names should be mapped to canonical names during preparation. Keep the untouched source CSV as the provenance artifact; write normalized/filtered outputs elsewhere.

## 2. Canonical historical record schema

| Canonical column | Type | Required | Rules / source mapping |
|---|---|---:|---|
| `State` | string | Yes | Trim whitespace; canonicalize known state aliases using a reviewed mapping. |
| `District` | string | Yes | Trim whitespace; preserve source value and reviewed canonical value. |
| `Market` | string | Yes | Preserve source name; canonicalize only reviewed aliases. Do not merge similarly named yards by guess. |
| `Commodity` | string | Yes | Normalize spelling/case with a documented mapping; target value `Tomato`. |
| `Variety` | string or null | No | Preserve source variety; null means not reported, not a fabricated default. |
| `Grade` | string or null | No | Preserve source grade; null means not reported. |
| `Arrival_Date` | date (`YYYY-MM-DD`) | Yes | Source currently uses `Arrival_Date`, displayed as `DD/MM/YYYY`; parse with an explicit day-first format. |
| `Min_Price` | decimal | Yes | Map from `Min_x0020_Price`; preserve the original text/value in the raw source. |
| `Max_Price` | decimal | Yes | Map from `Max_x0020_Price`. |
| `Modal_Price` | decimal | Yes | Map from `Modal_x0020_Price`; initial forecast target candidate. |
| `Price_Unit` | controlled string | Yes for validated data | Must come from verified source metadata or explicit source field. Current CSV has no unit field, so validation is blocked until verified. |
| `Source` | string | Yes | Dataset/resource name or source URL. Also retain `Source_File`, `Downloaded_At`, and license in a sidecar manifest. |

Recommended controlled unit representation: `INR/quintal` only if the official resource metadata confirms the unit for this export. Preserve the exact source unit separately as `Price_Unit_Source`. Do not infer a unit from the size of prices. If different source files have different units, do not combine their prices until the unit is verified and an explicit, documented conversion is approved.

Keep the raw column names and row data unchanged in `data/raw/`. Canonical names apply only to derived datasets.

## 3. Validation rules

### Dates

- Parse the current `DD/MM/YYYY` source format explicitly (for example, with Pandas `format="%d/%m/%Y"`); convert validated values to ISO `YYYY-MM-DD`.
- Reject/flag unparseable or missing arrival dates in the validated output and preserve the source row plus the reason in a review file.
- Compare each arrival date to the source download date. A future arrival date is a review error, not something to rewrite.
- Do not create dates for closed markets, holidays, or missing reports. A date absent from a series remains absent.

### Prices and units

- Parse `Min_Price`, `Max_Price`, and `Modal_Price` as finite decimal numbers. Flag blank, non-numeric, infinite, or negative values.
- Require `0 <= Min_Price <= Modal_Price <= Max_Price` for a row to pass price-band validation. Preserve rows that fail in the rejected/review output; never silently clamp or remove them.
- Flag zero or implausibly small/large prices for review. Use a documented robust comparison within the same commodity-market-variety-grade-unit series; an anomaly flag is not proof of an error.
- Require a verified `Price_Unit` before combining series. If unit is missing or ambiguous, mark the row `unit_unverified` and exclude it from model-ready validated data until resolved. Do not mix currency or units.
- Do not derive an average or substitute modal price when any source value is missing.

### Missing values and names

- `State`, `District`, `Market`, `Commodity`, `Arrival_Date`, the three price values, `Price_Unit`, and `Source` are required for a model-ready record.
- `Variety` and `Grade` may be null. Keep them null and count them in quality summaries; do not replace them with a made-up class. When grouping, treat null as a distinct unknown segment, not as equivalent to a named variety/grade.
- Normalize surrounding/repeated whitespace and use controlled alias tables for state, commodity, and market names. Keep both source and canonical names so every transformation is traceable.
- Apply `Tomato` name normalization only to known spelling/case variants. Do not combine products such as tomato varieties with a different commodity.

### Duplicates and conflicts

- Exact duplicate key: `Arrival_Date + State + District + Market + Commodity + Variety + Grade + Price_Unit`.
- If the same key and all three prices are identical across files, mark as an exact duplicate. Retain the raw rows and provenance in the audit log; only a documented exact-deduplication step may reduce these in the model-ready derivative.
- If the key repeats but prices or source attributes conflict, retain every source row in the conflict review file and exclude the key from the validated training file until reconciled. Never average conflicting prices or arbitrarily keep the first/last row.
- Report duplicate and conflict counts by source file and key. Do not count repeated market names alone as duplicate rows.

## 4. Combining daily CSV files

1. Store each original download as a separate immutable file under `data/raw/`, with its resource name, source URL, download date, and license noted in a sidecar manifest. Never edit a downloaded source file in place.
2. Read each CSV as text first (for example, Pandas `dtype="string"`) so headers and original values are preserved. Record source filename and row number for lineage.
3. Validate that each file has the required source fields. Map source header variants to the canonical schema; stop on missing required columns rather than guessing.
4. Normalize each file independently and append rows. Do not make a calendar by inventing non-reporting days.
5. Add `Source_File`, `Source`, `Downloaded_At`, and a stable `Source_Row_Number` to every derived row. Keep the original source header/value fields when practical.
6. Run missing-value, numeric, date, unit, duplicate, conflict, and anomaly checks across the combined files. Write a machine-readable manifest and QC summary with counts before/after normalization, flagged rows, and the exact script/version used.
7. Write combined normalized, target-filtered, and validated outputs to separate directories. Never overwrite an existing output without an explicit backup/overwrite decision; raw files remain immutable.

## 5. Filter Telangana Tomato and prepare a series

Filter using normalized values `State == "Telangana"` and `Commodity == "Tomato"`, while retaining the source labels. Validate any Bowenpally alias against the official market listing before canonicalizing it. The current snapshot contains 10 Telangana Tomato rows, all on one date, and none named Bowenpally; it cannot be treated as historical coverage.

Create one time series per:

```text
State + District + Market + Commodity + Variety + Grade + Price_Unit
```

Use `Arrival_Date` as the time index. Candidate target: `Modal_Price`; keep min/max prices as context and for quality checks. Sort each series chronologically and verify there is at most one resolved row per date/key after duplicate review. Do not collapse multiple varieties or grades unless a separate, documented aggregation is selected and supported by source arrivals/weights.

Before later training, inspect observations per series, date gaps, reporting span, and late-arriving corrections. Select a chronological holdout that represents the intended forecast horizon. A single-day snapshot is useful for schema verification only. A longer history is required to evaluate seasonality and generalization; target several years if the official historical export actually provides them, but report the available span rather than assuming it.

## 6. Recommended data folders

```text
data/
├── raw/
│   └── agmarknet/
│       └── <resource>_<download-date>_<sequence>.csv    # immutable originals
├── processed/
│   └── agmarknet/
│       ├── normalized/                                  # canonical names/types, all rows
│       ├── filtered/                                    # Telangana Tomato rows
│       ├── review/                                      # invalid, duplicate, conflict, anomaly rows
│       └── manifests/                                   # source and processing metadata
└── validated/
    └── market-prices/
        └── telangana_tomato_<unit>_<start>_<end>.csv    # passes agreed checks
```

The raw filename should identify the source and download date; do not use a filename that implies a multi-year archive until its period has been verified. Keep the existing `data/raw/agmarknet_market_prices.csv` as the original audit input; future downloads should be added as additional raw files, not replacements.

## 7. Collection completion checklist

- [ ] Obtain official historical Tomato price CSV/export and verify its actual date span.
- [ ] Confirm official source, license, source field names, and unit for this export.
- [ ] Confirm Telangana and Bowenpally appear, and count other Telangana Tomato markets.
- [ ] Keep source downloads immutable and record download metadata.
- [ ] Normalize, validate, and review flagged rows without fabricating dates or prices.
- [ ] Reconcile duplicate-price conflicts and unresolved units before marking any data model-ready.
- [ ] Report final row counts, unique dates, per-series date spans, missingness, duplicates, and QC flags.
- [ ] Only after this audit is satisfactory, proceed to a separate modeling step.
