# Historical Market Dataset Validation Report

**Audit date:** 2026-12-08<br>
**Scope:** Dataset integrity, price-unit evidence, source licensing, duplicate diagnosis, price outlier screening, and market-label handling. No source data was changed, no records were removed, and no processed dataset was created.

## Executive decision

The filtered data.gov.in download contains **7,258 rows and 11 columns**, with **2021-01-01 through 2026-12-07**, and represents Hyderabad, Telangana Tomato records. It is a useful candidate for descriptive historical analysis, subject to validation. It is **not ready for forecasting preprocessing/training** because the exact price unit is not documented in the resource metadata or downloaded file, duplicate market/date/variety/grade keys contain conflicting values, and 255 modal-price observations warrant review.

### Provenance warning

The historical download is now preserved in the project at `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv`. It was copied byte-for-byte from the supplied Downloads file; the source download was not modified. Verified SHA-256 for the project copy: `5e1c844291cbde071bddfaec07706380ace43be637fbd9605509eea564298ba2`. The original file in Downloads has the same SHA-256.

The existing `data/raw/agmarknet_market_prices.csv` is **a different file**: 12,445 rows × 10 columns; dates 2026-12-08 to 2026-12-08 (one unique date); 10 Telangana/Tomato rows. Its SHA-256 is `b44b26744858187cd0d2fd26da8e89b6ce9c5edb925d951e0fd00e241673ff27`. The detailed historical findings in this report apply to `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv`, not to that one-day national snapshot. Both files are preserved unchanged.

## 1. Price-unit investigation

### Evidence checked

- The exact resource is **“Variety-wise Daily Market Prices Data of Commodity”**, resource UUID `35985678-0d79-46b4-9ed6-6f13308a1d24`. Its catalog describes current daily mandi prices, names the Ministry of Agriculture and Farmers Welfare / Department of Agriculture and Farmers Welfare / Directorate of Marketing & Inspection (DMI) as the publishing organization, and lists commodity, market, variety, state and district fields. It does not state the unit for the price fields. [Exact resource page](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity).
- The resource-specific API/Swagger metadata at `https://data.gov.in/backend/dataapi/v1/swagger/35985678-0d79-46b4-9ed6-6f13308a1d24` describes the price fields as numeric values and identifies the license, but provides no unit property or unit text. The API schema is not unit evidence.
- The downloaded CSV has columns `Min_Price`, `Max_Price`, and `Modal_Price`, but no `Price_Unit`, currency, unit note, workbook metadata, or explanatory comment. Values alone cannot establish a unit.

### Finding and confidence

**Price unit: UNVERIFIED for this exact resource/export.** The observed values are consistent with a plausible rupees-per-quintal scale for some observations, but numeric plausibility is not evidence. Confidence that the unit cannot be verified from the consulted resource metadata/file: **high**. Confidence in any proposed unit such as Rs/quintal: **low / insufficient for transformation or model training**. Do not label, convert, compare across external sources, or publish these as rupees per quintal until DMI confirms the unit for this exact resource and export.

## 2. Duplicate analysis

The source has **0 rows participating in exact full-row duplicates** (exact duplicate count: 0); therefore no exact duplicate full rows were found. There are 7,104 distinct market/date groups, of which 154 contain multiple records (maximum 2 records per market/date). Multiple rows on a market/date are not inherently duplicates: **150** same-market/date groups contain more than one variety; separate variety/grade observations must be preserved.

At the finer candidate key **State + District + Market + Commodity + Arrival_Date + Variety + Grade**, 4 groups have repeated keys, representing **4 extra rows**. All four groups have conflicting prices, not exact duplicates:

| Arrival date | Market | Variety | Grade | Rows | Raw price triples (min / modal / max) |
|---|---|---|---|---:|---|
| 2025-12-09 | Gudimalkapur APMC | Local | Grade A | 2 | min 8, modal 16, max 32; min 80000, modal 160000, max 320000 |
| 2025-02-17 | Mahboob Manison | Deshi | FAQ | 2 | min 600, modal 800, max 1000; min 480, modal 540, max 600 |
| 2026-09-01 | RYTHU BAZAR ERRAGADDA | Deshi | Grade A | 2 | min 2100, modal 2100, max 2100; min 1900, modal 1990.6, max 2100 |
| 2026-09-24 | RYTHU BAZAR ERRAGADDA | Deshi | Grade A | 2 | min 1800, modal 1800, max 1800; min 1800, modal 1850, max 1900 |

The 2025-12-09 Gudimalkapur APMC pair (8/16/32 vs 80,000/160,000/320,000) is a particularly severe scale conflict. Do not deduplicate automatically. Preserve each row with a stable source row number, flag the duplicate-key group, and request source clarification. Any later modeling view should document an explicit review disposition and test sensitivity to including/excluding disputed rows; do not erase them from the audit/master copy.

## 3. Suspicious price screening

A robust, univariate Tukey screen on `Modal_Price` gives Q1=800, Q3=2000, IQR=1200, lower fence=-1000, and upper fence=3800. It flags **255 rows above 3800** and **0 below -1000**. The screen is a review flag, not a validity rule. Its upper threshold is dataset-wide and does not account for market, variety, season, unit or inflation; genuine spikes can be flagged.

There are no zero or negative prices, and **0** rows violate the min ≤ modal ≤ max ordering check. All prices parse as numeric. The minimum modal price is 16; the maximum is 160000.

A separate low-end review marker of modal price <200 (an exploratory screen only, not a validity threshold) finds one row: 2025-12-09, Gudimalkapur APMC, Local / Grade A, min 8, modal 16, max 32. It conflicts with the same-key 80,000 / 160,000 / 320,000 record above. No other modal price falls below 200. As the unit is unknown, absolute price cutoffs are not suitable for exclusion.

Flag count by market:

| Market label | Flagged rows |
|---|---:|
| Erragadda(Rythu Bazar) | 80 |
| Mahboob Manison | 74 |
| Bowenpally | 42 |
| L B Nagar | 34 |
| Gudimalkapur | 22 |
| Gudimalkapur APMC | 1 |
| Hyderabad (F&V) APMC | 1 |
| RYTHU BAZAR ERRAGADDA | 1 |

Flag count by year:

| Year | Flagged rows |
|---:|---:|
| 2021 | 43 |
| 2022 | 21 |
| 2023 | 59 |
| 2024 | 128 |
| 2025 | 3 |
| 2026 | 1 |

### All flagged market/date records

Each line preserves each flagged row's raw variety, grade and min/modal/max values. These are candidates for source review only; no record is classified as erroneous from price magnitude alone.

| Arrival date | Market label (unaltered) | Rows flagged | Variety / grade: min / modal / max |
|---|---|---:|---|
| 2021-11-23 | Bowenpally | 1 | Deshi / FAQ: 800 / 4000 / 5600 |
| 2021-11-24 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4000 / 5800 |
| 2021-11-25 | Bowenpally | 1 | Deshi / FAQ: 800 / 5000 / 6000 |
| 2021-12-06 | Bowenpally | 1 | Deshi / FAQ: 1200 / 3900 / 4400 |
| 2021-12-07 | Bowenpally | 1 | Deshi / FAQ: 1200 / 3900 / 4400 |
| 2021-12-08 | Bowenpally | 1 | Deshi / FAQ: 800 / 3900 / 4400 |
| 2021-12-10 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4200 / 4800 |
| 2022-06-11 | Bowenpally | 1 | Deshi / FAQ: 2000 / 4300 / 4800 |
| 2022-06-12 | Bowenpally | 1 | Deshi / FAQ: 2000 / 4300 / 4800 |
| 2022-06-13 | Bowenpally | 1 | Deshi / FAQ: 2000 / 4300 / 4800 |
| 2022-06-15 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4000 / 4400 |
| 2022-10-04 | Bowenpally | 1 | Deshi / FAQ: 400 / 4000 / 4500 |
| 2023-06-25 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4750 / 6000 |
| 2023-06-26 | Bowenpally | 1 | Deshi / FAQ: 1600 / 5800 / 7200 |
| 2023-06-27 | Bowenpally | 1 | Deshi / FAQ: 1600 / 5800 / 7200 |
| 2023-06-28 | Bowenpally | 1 | Deshi / FAQ: 800 / 5600 / 7200 |
| 2023-06-29 | Bowenpally | 1 | Deshi / FAQ: 1500 / 5100 / 6400 |
| 2023-06-30 | Bowenpally | 1 | Deshi / FAQ: 2000 / 7100 / 8800 |
| 2023-07-20 | Bowenpally | 1 | Deshi / FAQ: 2000 / 5000 / 6000 |
| 2024-06-18 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4000 / 5200 |
| 2024-06-19 | Bowenpally | 1 | Deshi / FAQ: 1000 / 5000 / 6800 |
| 2024-06-21 | Bowenpally | 1 | Deshi / FAQ: 800 / 4500 / 6800 |
| 2024-06-22 | Bowenpally | 1 | Deshi / FAQ: 1600 / 4500 / 6000 |
| 2024-06-23 | Bowenpally | 1 | Deshi / FAQ: 1600 / 4200 / 5600 |
| 2024-06-24 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4500 / 5200 |
| 2024-07-13 | Bowenpally | 1 | Deshi / FAQ: 1000 / 4000 / 4800 |
| 2024-07-14 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4000 / 5200 |
| 2024-07-15 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4000 / 5400 |
| 2024-07-16 | Bowenpally | 1 | Deshi / FAQ: 1600 / 5000 / 6400 |
| 2024-07-17 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4500 / 6200 |
| 2024-07-18 | Bowenpally | 1 | Deshi / FAQ: 1600 / 5000 / 6000 |
| 2024-07-19 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4000 / 5000 |
| 2024-07-20 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4000 / 4800 |
| 2024-09-30 | Bowenpally | 1 | Deshi / FAQ: 800 / 4800 / 5200 |
| 2024-10-03 | Bowenpally | 1 | Deshi / FAQ: 1000 / 5000 / 6000 |
| 2024-10-04 | Bowenpally | 1 | Deshi / FAQ: 800 / 5000 / 7200 |
| 2024-10-05 | Bowenpally | 1 | Deshi / FAQ: 1200 / 5000 / 6000 |
| 2024-10-06 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4500 / 5600 |
| 2024-10-07 | Bowenpally | 1 | Deshi / FAQ: 800 / 5000 / 6000 |
| 2024-10-08 | Bowenpally | 1 | Deshi / FAQ: 1200 / 5000 / 6000 |
| 2024-10-14 | Bowenpally | 1 | Deshi / FAQ: 1200 / 4000 / 5200 |
| 2024-10-25 | Bowenpally | 1 | Deshi / FAQ: 3000 / 5000 / 5500 |
| 2021-10-07 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4200 / 4200 / 4200 |
| 2021-10-11 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4400 / 4400 / 4400 |
| 2021-10-12 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4000 / 4000 / 4000 |
| 2021-11-06 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4000 / 4000 / 4000 |
| 2021-11-09 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4200 / 4200 / 4200 |
| 2021-11-13 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4200 / 4200 / 4200 |
| 2021-11-14 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4200 / 4200 / 4200 |
| 2021-11-16 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4600 / 4600 / 4600 |
| 2021-11-17 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5000 / 5000 / 5000 |
| 2021-11-18 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5000 / 5000 / 5000 |
| 2021-11-20 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5000 / 5000 / 5000 |
| 2021-11-21 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5000 / 5000 / 5000 |
| 2021-11-22 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5000 / 5000 / 5000 |
| 2021-11-23 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5800 / 5800 / 5800 |
| 2021-11-24 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6000 / 6000 / 6000 |
| 2021-11-25 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6200 / 6200 / 6200 |
| 2021-12-05 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4000 / 4000 / 4000 |
| 2021-12-06 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4600 / 4600 / 4600 |
| 2021-12-09 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5000 / 5000 / 5000 |
| 2021-12-26 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4200 / 4200 / 4200 |
| 2022-06-02 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4600 / 4600 / 4600 |
| 2022-06-07 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5800 / 5800 / 5800 |
| 2022-06-09 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5800 / 5800 / 5800 |
| 2022-06-11 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5000 / 5000 / 5000 |
| 2022-06-13 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5000 / 5000 / 5000 |
| 2022-06-14 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5400 / 5400 / 5400 |
| 2022-06-15 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4600 / 4600 / 4600 |
| 2022-06-16 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4600 / 4600 / 4600 |
| 2022-09-03 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2022-09-04 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2022-09-05 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2022-09-11 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2022-09-13 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2022-10-03 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2022-10-04 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4700 / 4700 / 4700 |
| 2022-10-17 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2023-06-13 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2023-06-14 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2023-06-15 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4100 / 4100 / 4100 |
| 2023-06-17 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2023-06-25 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6300 / 6300 / 6300 |
| 2023-07-20 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6300 / 6300 / 6300 |
| 2023-08-06 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6300 / 6300 / 6300 |
| 2023-08-08 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6300 / 6300 / 6300 |
| 2023-08-09 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6300 / 6300 / 6300 |
| 2023-08-10 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5900 / 5900 / 5900 |
| 2023-08-17 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2024-06-04 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2024-06-11 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4700 / 4700 / 4700 |
| 2024-06-12 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4700 / 4700 / 4700 |
| 2024-06-15 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4700 / 4700 / 4700 |
| 2024-06-16 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5700 / 5700 / 5700 |
| 2024-06-17 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4700 / 4700 / 4700 |
| 2024-06-19 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 7100 / 7100 / 7100 |
| 2024-06-22 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6300 / 6300 / 6300 |
| 2024-06-23 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5900 / 5900 / 5900 |
| 2024-06-24 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5500 / 5500 / 5500 |
| 2024-06-27 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-07-01 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-07-02 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-07-03 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-07-04 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-07-06 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4100 / 4100 / 4100 |
| 2024-07-09 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-07-10 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-07-13 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5100 / 5100 / 5100 |
| 2024-07-20 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5100 / 5100 / 5100 |
| 2024-07-22 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5100 / 5100 / 5100 |
| 2024-07-24 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4700 / 4700 / 4700 |
| 2024-09-19 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2024-09-21 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2024-09-23 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-09-28 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4700 / 4700 / 4700 |
| 2024-10-05 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 6300 / 6300 / 6300 |
| 2024-10-14 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 5500 / 5500 / 5500 |
| 2024-10-15 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4700 / 4700 / 4700 |
| 2024-10-19 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4100 / 4100 / 4100 |
| 2024-10-23 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 3900 / 3900 / 3900 |
| 2024-12-01 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4300 / 4300 / 4300 |
| 2024-12-02 | Erragadda(Rythu Bazar) | 1 | Deshi / FAQ: 4100 / 4100 / 4100 |
| 2021-11-20 | Gudimalkapur | 1 | Deshi / FAQ: 2500 / 4000 / 5500 |
| 2021-11-24 | Gudimalkapur | 1 | Deshi / FAQ: 3500 / 5000 / 7000 |
| 2021-11-25 | Gudimalkapur | 1 | Deshi / FAQ: 3000 / 5000 / 7000 |
| 2021-12-07 | Gudimalkapur | 1 | Deshi / FAQ: 2000 / 4000 / 6000 |
| 2023-06-25 | Gudimalkapur | 1 | Deshi / FAQ: 1600 / 4600 / 6400 |
| 2023-06-26 | Gudimalkapur | 1 | Deshi / FAQ: 1600 / 6000 / 7200 |
| 2023-06-27 | Gudimalkapur | 1 | Deshi / FAQ: 1600 / 6200 / 8000 |
| 2023-06-28 | Gudimalkapur | 1 | Deshi / FAQ: 1200 / 5000 / 6000 |
| 2023-06-29 | Gudimalkapur | 1 | Deshi / FAQ: 1600 / 5600 / 7600 |
| 2023-06-30 | Gudimalkapur | 1 | Deshi / FAQ: 2400 / 7000 / 9200 |
| 2024-06-18 | Gudimalkapur | 1 | Deshi / FAQ: 1600 / 4200 / 6800 |
| 2024-06-19 | Gudimalkapur | 1 | Deshi / FAQ: 2000 / 4500 / 7200 |
| 2024-06-20 | Gudimalkapur | 1 | Deshi / FAQ: 2000 / 4000 / 8800 |
| 2024-06-23 | Gudimalkapur | 1 | Deshi / FAQ: 1200 / 4000 / 7200 |
| 2024-06-25 | Gudimalkapur | 1 | Deshi / FAQ: 1600 / 4000 / 7200 |
| 2024-07-15 | Gudimalkapur | 1 | Deshi / FAQ: 2000 / 4800 / 6000 |
| 2024-07-16 | Gudimalkapur | 1 | Deshi / FAQ: 2000 / 4800 / 7200 |
| 2024-07-17 | Gudimalkapur | 1 | Deshi / FAQ: 1600 / 4800 / 7200 |
| 2024-07-18 | Gudimalkapur | 1 | Deshi / FAQ: 1200 / 4800 / 6800 |
| 2024-07-19 | Gudimalkapur | 1 | Deshi / FAQ: 1200 / 4400 / 5600 |
| 2024-07-22 | Gudimalkapur | 1 | Deshi / FAQ: 400 / 4000 / 5600 |
| 2024-10-14 | Gudimalkapur | 1 | Deshi / FAQ: 1200 / 4000 / 6000 |
| 2025-12-09 | Gudimalkapur APMC | 1 | Local / Grade A: 80000 / 160000 / 320000 |
| 2025-11-25 | Hyderabad (F&V) APMC | 1 | Tomato / Local: 3200 / 4000 / 4800 |
| 2021-11-17 | L B Nagar | 1 | Deshi / FAQ: 4000 / 5000 / 6000 |
| 2021-11-18 | L B Nagar | 1 | Deshi / FAQ: 4800 / 5400 / 6000 |
| 2021-11-19 | L B Nagar | 1 | Deshi / FAQ: 3000 / 4000 / 5000 |
| 2021-11-20 | L B Nagar | 1 | Deshi / FAQ: 4000 / 5000 / 6000 |
| 2021-11-21 | L B Nagar | 1 | Deshi / FAQ: 3000 / 4500 / 6000 |
| 2021-11-23 | L B Nagar | 1 | Deshi / FAQ: 4000 / 5000 / 6000 |
| 2021-11-24 | L B Nagar | 1 | Deshi / FAQ: 4800 / 5800 / 6800 |
| 2021-11-25 | L B Nagar | 1 | Deshi / FAQ: 3200 / 4400 / 5600 |
| 2021-12-06 | L B Nagar | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2021-12-09 | L B Nagar | 1 | Deshi / FAQ: 4000 / 4400 / 4800 |
| 2021-12-10 | L B Nagar | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2021-12-11 | L B Nagar | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2023-06-26 | L B Nagar | 1 | Deshi / FAQ: 4000 / 5600 / 7200 |
| 2023-06-27 | L B Nagar | 1 | Deshi / FAQ: 4000 / 5400 / 6800 |
| 2023-08-10 | L B Nagar | 1 | Deshi / FAQ: 3200 / 4600 / 6000 |
| 2023-08-17 | L B Nagar | 1 | Deshi / FAQ: 2800 / 4200 / 5600 |
| 2024-06-17 | L B Nagar | 1 | Deshi / FAQ: 2200 / 4100 / 6000 |
| 2024-06-18 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4400 / 6400 |
| 2024-06-19 | L B Nagar | 1 | Deshi / FAQ: 2800 / 5000 / 7200 |
| 2024-06-20 | L B Nagar | 1 | Deshi / FAQ: 2800 / 5000 / 7200 |
| 2024-06-21 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4400 / 6400 |
| 2024-06-22 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4200 / 6000 |
| 2024-06-23 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4200 / 6000 |
| 2024-07-16 | L B Nagar | 1 | Deshi / FAQ: 2000 / 4000 / 6000 |
| 2024-07-17 | L B Nagar | 1 | Deshi / FAQ: 4000 / 5600 / 7200 |
| 2024-07-18 | L B Nagar | 1 | Deshi / FAQ: 2800 / 4600 / 6400 |
| 2024-07-19 | L B Nagar | 1 | Deshi / FAQ: 2800 / 4200 / 5600 |
| 2024-10-03 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4200 / 6000 |
| 2024-10-04 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4200 / 6000 |
| 2024-10-05 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4100 / 5800 |
| 2024-10-06 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4000 / 6000 |
| 2024-10-07 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4000 / 6000 |
| 2024-10-08 | L B Nagar | 1 | Deshi / FAQ: 2400 / 4000 / 6000 |
| 2024-10-15 | L B Nagar | 1 | Deshi / FAQ: 2800 / 4000 / 5600 |
| 2023-06-26 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 5600 / 6800 |
| 2023-06-27 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 5600 / 7200 |
| 2023-06-28 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 6000 / 6400 |
| 2023-06-29 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 6000 / 8000 |
| 2023-06-30 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 6000 / 8000 |
| 2023-07-02 | Mahboob Manison | 1 | Deshi / FAQ: 6000 / 8000 / 10000 |
| 2023-07-03 | Mahboob Manison | 1 | Deshi / FAQ: 6400 / 7600 / 8800 |
| 2023-07-05 | Mahboob Manison | 1 | Deshi / FAQ: 7200 / 8000 / 10000 |
| 2023-07-06 | Mahboob Manison | 1 | Deshi / FAQ: 7200 / 8800 / 10400 |
| 2023-07-07 | Mahboob Manison | 1 | Deshi / FAQ: 6400 / 8000 / 8800 |
| 2023-07-08 | Mahboob Manison | 1 | Deshi / FAQ: 6400 / 7200 / 8000 |
| 2023-07-09 | Mahboob Manison | 1 | Deshi / FAQ: 6000 / 7200 / 8800 |
| 2023-07-10 | Mahboob Manison | 1 | Deshi / FAQ: 6000 / 8000 / 10000 |
| 2023-07-11 | Mahboob Manison | 1 | Deshi / FAQ: 6000 / 8000 / 10000 |
| 2023-07-12 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9400 / 10800 |
| 2023-07-13 | Mahboob Manison | 1 | Deshi / FAQ: 6400 / 10000 / 11200 |
| 2023-07-14 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9200 / 10400 |
| 2023-07-15 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9200 / 10400 |
| 2023-07-16 | Mahboob Manison | 1 | Deshi / FAQ: 6000 / 8000 / 10000 |
| 2023-07-18 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9600 / 10800 |
| 2023-07-19 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9600 / 11200 |
| 2023-07-20 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9000 / 10000 |
| 2023-07-21 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9000 / 10000 |
| 2023-07-22 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9000 / 10000 |
| 2023-07-23 | Mahboob Manison | 1 | Deshi / FAQ: 6000 / 8000 / 10000 |
| 2023-07-24 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9600 / 11200 |
| 2023-07-25 | Mahboob Manison | 1 | Deshi / FAQ: 8000 / 9600 / 11200 |
| 2023-07-26 | Mahboob Manison | 1 | Deshi / FAQ: 9600 / 10400 / 11200 |
| 2023-07-27 | Mahboob Manison | 1 | Deshi / FAQ: 9600 / 10400 / 11200 |
| 2023-07-28 | Mahboob Manison | 1 | Deshi / FAQ: 9600 / 10400 / 11200 |
| 2023-08-10 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4600 / 6000 |
| 2024-06-10 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4400 / 4800 |
| 2024-06-11 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4600 / 5200 |
| 2024-06-12 | Mahboob Manison | 1 | Deshi / FAQ: 3600 / 4000 / 4400 |
| 2024-06-15 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4800 / 5600 |
| 2024-06-17 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 5000 / 6000 |
| 2024-06-18 | Mahboob Manison | 1 | Tomato / FAQ: 4000 / 5000 / 6000 |
| 2024-06-19 | Mahboob Manison | 1 | Deshi / FAQ: 4800 / 5400 / 6000 |
| 2024-06-20 | Mahboob Manison | 1 | Deshi / FAQ: 4800 / 5800 / 6800 |
| 2024-06-21 | Mahboob Manison | 1 | Deshi / FAQ: 4800 / 5800 / 6800 |
| 2024-06-22 | Mahboob Manison | 1 | Deshi / FAQ: 4800 / 5400 / 6000 |
| 2024-06-23 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4200 / 5200 |
| 2024-06-24 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 5200 |
| 2024-06-25 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4400 / 5600 |
| 2024-07-10 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-07-11 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-07-12 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4800 / 5600 |
| 2024-07-13 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4400 / 4800 |
| 2024-07-14 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4800 / 5600 |
| 2024-07-15 | Mahboob Manison | 1 | Deshi / FAQ: 3250 / 4000 / 4800 |
| 2024-07-16 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 5000 / 6000 |
| 2024-07-17 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4800 / 5600 |
| 2024-07-18 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4800 / 5600 |
| 2024-07-19 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 5000 / 6000 |
| 2024-07-20 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-07-21 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-07-22 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-07-23 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-07-25 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-07-26 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-09-25 | Mahboob Manison | 1 | Deshi / FAQ: 2800 / 4000 / 4400 |
| 2024-09-28 | Mahboob Manison | 1 | Deshi / FAQ: 2800 / 4000 / 4800 |
| 2024-09-29 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4000 / 4800 |
| 2024-10-03 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 5600 / 7200 |
| 2024-10-04 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 5600 / 7200 |
| 2024-10-05 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 5600 / 7200 |
| 2024-10-06 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4600 / 6000 |
| 2024-10-07 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4600 / 6000 |
| 2024-10-08 | Mahboob Manison | 1 | Deshi / FAQ: 2400 / 4800 / 7200 |
| 2024-10-09 | Mahboob Manison | 1 | Deshi / FAQ: 4000 / 4800 / 6000 |
| 2024-10-11 | Mahboob Manison | 1 | Deshi / FAQ: 2800 / 4000 / 4800 |
| 2024-10-13 | Mahboob Manison | 1 | Deshi / FAQ: 3200 / 4600 / 6000 |
| 2024-10-15 | Mahboob Manison | 1 | Deshi / FAQ: 2400 / 4000 / 5600 |
| 2025-08-06 | Mahboob Manison | 1 | Deshi / FAQ: 2400 / 4000 / 4400 |
| 2026-09-21 | RYTHU BAZAR ERRAGADDA | 1 | Deshi / Grade A: 3900 / 3900 / 3900 |

### Interpretation

The most extreme observation is Gudimalkapur APMC, 2025-12-09, Local / Grade A, modal 160000; it conflicts with a same-key row at modal 16. This pair is more suggestive of a unit/scale or transcription issue than a supported market movement, but the source must confirm. Separately, Mahboob Manison has a short consecutive run in July 2023 with modal values around 9,000–10,400. A multi-day cluster may reflect a genuine market event or an upstream issue; without an independently verified same-market/date source and known price unit, this audit cannot decide. The 255 flagged rows span multiple markets and years, so they cannot be safely deleted or called errors based on a global cutoff.

## 4. Market-name analysis

Market labels in the file are preserved verbatim. Bowenpally and Bowenpally APMC are separate source values and remain separate in all counts. The file contains **1,425 Bowenpally** rows and **524 Bowenpally APMC** rows. Their date ranges meet around a naming transition; the two labels overlap on 2025-11-01 through 2025-11-05, and on each of those five days their available variety/grade/price tuples match. This is evidence of possible aliasing or duplicated reporting, but **not official proof of market identity**.

Other labels also merit authority mapping review: `Gudimalkapur` / `Gudimalkapur APMC` have five overlapping dates with matching tuples; `Mahboob Manison` / `Mahboob Manison APMC` have four overlapping dates with matching tuples; `L B Nagar` / `L B Nagar APMC` and `Erragadda(Rythu Bazar)` / `RYTHU BAZAR ERRAGADDA` have non-overlapping spans in this file. A temporal split or matching rows alone cannot prove equivalence. Preserve exact raw labels. Do not merge, fuzzy-match, or replace labels. If DMI/Telangana market authorities provide stable market codes or a written alias crosswalk, store a separate, versioned `market_id`/normalized label mapping and retain the original label and mapping evidence. Until then leave ambiguous labels unmapped and Bowenpally labels separate.

## 5. License and attribution

The exact resource UUID is the one associated with the supplied download filename and the resource page above. Its resource-specific Swagger metadata identifies **Government Open Data License – India (GODL-India)**. The official GODL page requires users to acknowledge the provider, source and license, including the resource URL/URI; it also prohibits suggesting endorsement and excludes data the provider is not authorized to license and other listed exceptions. [Official GODL-India terms](https://data.gov.in/Godl).

**Reuse status:** resource metadata/license designation verified; resource-specific attribution obligations verified. This is not a legal opinion about any separate restrictions in the downloaded copy or the accuracy of its resource association. Preserve the exact resource URL, source/publisher, download date, file hash and license in any future manifest. Do not redistribute or publish the CSV as part of this step. Suggested attribution for a future application or report, subject to retaining the resource link and access date: “Directorate of Marketing & Inspection, Ministry of Agriculture & Farmers Welfare, ‘Variety-wise Daily Market Prices Data of Commodity,’ Open Government Data Platform India, resource UUID 35985678-0d79-46b4-9ed6-6f13308a1d24, https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity. Published under Government Open Data License–India, https://data.gov.in/Godl.”

## 6. Remaining limitations

- The project `data/raw/agmarknet_market_prices.csv` is not the historical 7,258-row export; provenance/path mismatch must be resolved.
- No price-unit statement appears in the exact resource metadata/API schema or file. DMI confirmation is needed.
- The four repeated candidate keys conflict; records need source-level adjudication.
- Statistical outlier screening cannot distinguish genuine market shocks from errors without verified unit, market-level context and independent source evidence.
- Market aliases, including Bowenpally and Bowenpally APMC, lack an official identity crosswalk.
- The downloaded data ends on 2026-12-07, while the requested filter’s end date was 2026-12-08; the export does not demonstrate data through the filter end date.
- Dataset gaps and historical coverage do not imply continuous daily observations. Missing market/date records must not be interpolated as observed prices.
- This validation does not establish whether all values in the file are complete or faithfully represent the portal response beyond the file-level checks above.

## 7. Safe processing plan (not executed)

Do **not** create `data/processed/telangana_tomato_prices.csv` yet. Once the unit and duplicate policy are sufficiently established and approved, process a copy through a reproducible script that:

1. Reads the original file read-only and records source URI, download date, SHA-256, encoding, schema, and source row number.
2. Preserves each raw field and exact market label; parses `Arrival_Date` into a separate ISO date field without changing the source column.
3. Adds explicit validation columns (numeric parse status, unit status, min/modal/max order, duplicate-group ID, outlier-screen flag, market-map status, review disposition). Keep every record; never silently discard or overwrite.
4. Uses `Price_Unit=UNVERIFIED` until DMI confirms it. Do not normalize/convert the price scale before then.
5. Flags the four repeated candidate keys and all statistical outliers for adjudication. Keep both members of every conflicting pair in the audit output; if a training view later excludes unresolved records, document the selection rule and record IDs, and retain an all-record validated output separately.
6. Normalizes market names only through an evidence-backed, versioned crosswalk keyed by official market identifiers. Keep Bowenpally and Bowenpally APMC separate pending confirmation.
7. Writes a new versioned output plus a machine-readable transformation log/manifest; checks row counts and hashes; never writes to `data/raw/`.

## Final readiness decision

| Use | Assessment | Reason |
|---|---|---|
| Historical Tomato market-price description | **Partially Suitable** | Multi-year, numeric records exist, but unit is unverified and conflicts/outliers require flags and provenance resolution. |
| Telangana Tomato market analysis | **Partially Suitable** | Correct geography/commodity in the downloaded file, but unit and label aliases are unresolved. |
| Bowenpally-specific forecasting | **Not Ready** | Bowenpally has historical records, but the unit is unverified, observations are gappy, market alias identity is unresolved, and conflict/outlier treatment needs documented review. |
| Forecasting preprocessing/training | **Not Ready** | Unit uncertainty and unresolved conflicting duplicate keys prevent an interpretable target series. |

**Next step:** Ask the DMI resource owner/data officer to confirm in writing the price unit for resource UUID `35985678-0d79-46b4-9ed6-6f13308a1d24`, and request a market-ID crosswalk for Bowenpally/Bowenpally APMC plus clarification of the four conflicting same-key records. The exact historical CSV is now present at `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv` with its verified hash and source provenance. After the unit, conflict, and market mapping confirmations, approve the explicit handling rules before generating the processed dataset.
