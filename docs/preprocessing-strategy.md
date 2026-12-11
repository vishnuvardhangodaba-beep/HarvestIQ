# Tomato Market Forecasting Preprocessing Strategy

**Status:** Design only. No preprocessing has been performed.<br>
**Source:** `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv`<br>
**Related evidence:** `docs/tomato-market-eda-report.md`, `docs/historical-dataset-validation-report.md`, and `docs/data-quality-issue-register.md`.

## 1. Dataset overview and forecasting objective

The historical CSV contains 7,258 rows and 11 columns, covering Telangana Tomato market observations in Hyderabad district from 2021-01-01 to 2026-12-07. It has 15 market labels and 2,042 unique arrival dates. The separate `data/raw/agmarknet_market_prices.csv` is a one-day national snapshot and is excluded from this strategy.

The proposed objective is to forecast a future Tomato modal-price value for a specified market and forecast horizon, using only information available at the forecast origin. This objective remains provisional until the official price unit, market identities, repeated records, and target grain are clarified. No currency or unit is assumed.

## 2. Date preprocessing strategy

- Parse `Arrival_Date` explicitly using day-first format (`DD/MM/YYYY`), preserving the original text in the raw source and writing any parsed ISO date to a separate processed field.
- Validate parse success, valid calendar dates, and the observed bounds. The inspected file has no unparseable dates and spans 2021-01-01 through 2026-12-07.
- Derive calendar features only from the parsed date: day of month, month, year, day of week, and a documented seasonal representation (for example, month or a cyclic encoding). Do not claim an agronomic season definition without an authoritative calendar.
- Sort records chronologically within the eventual forecasting series. Keep a deterministic tie-breaker such as source row number when dates repeat.
- Never infer an observation for a date absent from the source.

## 3. Market preprocessing strategy

- Preserve the source `Market` label unchanged. Keep `Bowenpally` (1,425 records) and `Bowenpally APMC` (524 records) separate pending official confirmation. Their five overlapping dates with matching values are not sufficient proof of identity.
- Proposed design: retain `Market_Raw` and add a separate nullable `Market_ID` / `Market_Normalized` only when an official market code or written market-authority crosswalk supports the mapping. Keep mapping source, version, and effective dates in a separate crosswalk.
- No automatic fuzzy matching, spelling cleanup that changes identity, or market merging. Apply the same evidence standard to other apparent label variants noted in the EDA and validation reports.

## 4. Missing data strategy

- The EDA found 125 calendar dates with no record in any market across the full dataset span. These are missing observations, not zero prices and not blank cells in existing rows.
- The source CSV has no missing cells in its 11 columns. Preserve that distinction in quality reporting: cell-level nulls and absent market/date observations are different conditions.
- Build a calendar index for analysis only if required, mark absent observations as missing, and retain an observation indicator. Do not blindly forward-fill, interpolate, or use zero to fill missing prices.
- Any later imputation must have a defined use case, be fitted only on training history, be evaluated for bias, and be recorded as a derived value. No imputation is approved by this strategy.

## 5. Conflicting record strategy

Candidate duplicate grain: State + District + Market + Commodity + Arrival_Date + Variety + Grade. The source has four repeated-key groups with different price triples:

| Date | Market | Variety | Grade | Source values (min / modal / max) |
|---|---|---|---|---|
| 2025-02-17 | Mahboob Manison | Deshi | FAQ | 600 / 800 / 1,000; 480 / 540 / 600 |
| 2025-12-09 | Gudimalkapur APMC | Local | Grade A | 8 / 16 / 32; 80,000 / 160,000 / 320,000 |
| 2026-09-01 | RYTHU BAZAR ERRAGADDA | Deshi | Grade A | 2,100 / 2,100 / 2,100; 1,900 / 1,990.6 / 2,100 |
| 2026-09-24 | RYTHU BAZAR ERRAGADDA | Deshi | Grade A | 1,800 / 1,800 / 1,800; 1,800 / 1,850 / 1,900 |

Possible resolution routes, only after source clarification, include establishing that a row is a correction/revision using source record identifiers, retaining both as distinct source observations if the source confirms that interpretation, or excluding unresolved keys from a specific model view under a documented rule while retaining them in the auditable master. Do not average the values, select one arbitrarily, or delete either row. Wait for DMI guidance before choosing a resolution.

## 6. Outlier strategy

The EDA's Tukey 1.5×IQR screen on `Modal_Price` used Q1=800 and Q3=2,000, producing an upper fence of 3,800 and flagging 255 observations above it. These are review flags, not confirmed errors. The 2025-12-09 Gudimalkapur APMC conflict includes modal values 16 and 160,000; the unit and the records remain unresolved.

Preserve each original observation and add a separate flag with the screening rule/version. Do not remove, cap, or correct outliers automatically. Review them against authoritative source records and market context once available. Fit any statistical threshold using training data only to avoid leakage.

## 7. Price normalization

The CSV price fields and exact resource metadata do not establish a price unit. Confirm the official unit and currency basis with DMI for this exact resource/export before labeling, comparing, or converting values. Until written confirmation, record unit status as `UNVERIFIED` and retain values in their source scale.

After confirmation, document the source evidence, unit, any conversion factor, and target unit. Apply conversion to a derived field while retaining all raw values. Do not convert based on plausibility or assumptions such as ₹/quintal.

## 8. Feature engineering plan and leakage controls

Candidate inputs after upstream decisions are resolved:

- **Historical prices:** past modal prices and, if justified, past minimum and maximum values for the same approved series.
- **Lag features:** values at prior observed periods (for example, one-day, seven-day, or 30-day lags only where frequency and missingness semantics are explicitly defined). A “lag 1” must not silently mean the previous available row if the intended meaning is the previous calendar day.
- **Rolling statistics:** trailing means/medians and variability windows, calculated from prior observations only. Require a minimum history rule and preserve missing-window status rather than leaking future data backward.
- **Calendar features:** day, month, year, weekday and documented season representation from `Arrival_Date`.
- **Market-specific features:** categorical market identifier from an approved crosswalk; variety and grade only if the forecast grain retains those categories and their definitions are adequate.

At each forecast origin, features must use information available on or before that origin. Do not calculate rolling windows centered on the target date, use future prices, compute normalization statistics across the full dataset, or create lags across unresolved duplicate rows. Fit encoders, scalers, feature selection, and imputation using the training window only. Build lag/rolling features separately within each market series (and variety/grade if included).

## 9. Forecasting dataset design

- **Proposed grain:** one target observation per arrival date × official market ID × commodity × variety × grade. Since the source has repeated rows at this candidate grain, it cannot yet be enforced. A market-only daily series would require an explicit, approved aggregation/selection rule across variety and grade.
- **Proposed target:** `Modal_Price`, because the project objective and source schema identify modal price as the forecast quantity. This remains blocked until DMI confirms the unit and repeated-key interpretation. Preserve min/max as separate observations/features, not as substitutes for the target.
- **Chronological splits:** use ordered, expanding or rolling time splits, e.g. an earliest period for training, the next contiguous period for validation, and the latest contiguous period for final testing. Set exact cut dates only after checking series coverage and sample counts for each selected market/grain. Keep all dates for a given forecast origin in the appropriate temporal partition.
- Do not randomly split observations. Ensure lag features in validation/test use only earlier history that would have been available at prediction time. Do not let duplicate rows for the same target key cross split boundaries.
- Compare forecasts with simple baselines later; this is a design recommendation, not model training.

## 10. Data quality and reproducibility

- Keep the raw CSV read-only and preserve its checksum. Never write derived columns back into it.
- Use a version-controlled preprocessing script/configuration after approval. Record source path, checksum, schema, software versions, run timestamp, and all parameters.
- Log row counts before and after each operation, parse failures, missing dates, duplicate groups, outlier flags, market mappings, exclusions, and any unit conversions. No row may disappear without a recorded reason and decision.
- Store an auditable processed dataset separately from raw data. Retain source row identifiers and raw labels/values alongside derived columns. Maintain a transformation manifest and issue-resolution log.
- Re-run deterministically from the same source hash and configuration; compare output hashes or stable row-level checks to detect unintended changes.

## 11. Blocked decisions

These require DMI or the relevant market authority before forecasting preprocessing can be finalized:

1. Official unit and currency basis for minimum, maximum, and modal price fields in this exact resource/export.
2. Meaning and validity of each of the four conflicting repeated-key groups, especially the Gudimalkapur APMC values 16 and 160,000 for modal price.
3. Whether `Bowenpally` and `Bowenpally APMC` represent the same official market, with stable market identifiers or written confirmation. Similar possible label variants also need an authoritative crosswalk before mapping.
4. Source definitions for commodity code, variety, and grade if those fields are to drive the model grain or categorical features.
5. Confirmation of the intended forecasting grain and the rule for observations that remain repeated after official clarification. This project decision should follow, not precede, the source response.

The 125 absent calendar dates do not require DMI to be filled. Their treatment can be specified as missing observations through documented processing rules. The 255 Tukey flags likewise remain review flags unless specific rows are confirmed by the source as errors.

**Current decision:** Planning only. Forecasting preprocessing is blocked pending the clarifications above and explicit approval of the processing rules. No dataset or application code was modified while preparing this strategy.
