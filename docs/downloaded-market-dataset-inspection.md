# Downloaded Market Dataset Inspection

## File information

- **Supplied file:** `35985678-0d79-46b4-9ed6-6f13308a1d24_c20e9a0df8c98ae98372d583efec5660.csv`
- **Project-relative file:** `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv`
- **Verified project-file SHA-256:** `5e1c844291cbde071bddfaec07706380ace43be637fbd9605509eea564298ba2`
- **Actual format:** CSV (UTF-8; no BOM). The supplied file is not an Excel workbook, despite being described as an Excel download.
- **File size:** 581,818 bytes.
- **SHA-256:** `5e1c844291cbde071bddfaec07706380ace43be637fbd9605509eea564298ba2`
- **Inspection:** Python and pandas, read-only. The original file was not changed.
- **Worksheets:** Not applicable; CSV files do not contain worksheets.
- **Data dimensions:** 7,258 data rows × 11 columns.
- **Header:** Row 1 is the header; no title or metadata rows precede it.
- **Empty/malformed structure:** 0 blank data rows, 0 entirely empty columns, 0 entirely empty rows, and all 7,259 logical CSV rows (including the header) have 11 fields. No metadata section was present.

## Columns and types

Pandas inferred these types from the supplied CSV. `Arrival_Date` was stored as text in the raw import and parsed separately as a day-first date for date analysis. Day-first interpretation is supported by 4,420 values whose first date component is greater than 12.

| Column | Pandas inferred type | Present? | Notes |
|---|---|---:|---|
| `Arrival_Date` | object (text) | Yes | Parsed as DD/MM/YYYY for audit calculations. |
| `Commodity` | object (text) | Yes | All rows contain Tomato. |
| `Commodity_Code` | int64 | Yes | Value is 78 in all rows. |
| `District` | object (text) | Yes | All rows contain Hyderabad. |
| `Grade` | object (text) | Yes | Seven labels; counts below. |
| `Market` | object (text) | Yes | 15 distinct labels. |
| `Max_Price` | int64 | Yes | Numeric in all rows. |
| `Min_Price` | int64 | Yes | Numeric in all rows. |
| `Modal_Price` | float64 | Yes | Numeric in all rows; includes decimal values. |
| `State` | object (text) | Yes | All rows contain Telangana. |
| `Variety` | object (text) | Yes | Five labels; counts below. |

All requested fields are present: Arrival Date, Commodity, Commodity Code, State, District, Market, Variety, Grade, Minimum Price, Maximum Price, and Modal Price. There are no additional columns.

## Actual date coverage and counts

- **Earliest arrival date:** 2021-01-01
- **Latest arrival date:** 2026-12-07
- **Unique arrival dates:** 2,042
- **Years represented:** 2021, 2022, 2023, 2024, 2025, 2026 (six calendar years)
- **Requested end date vs. file:** The applied filter was through 2026-12-08, but the latest record in this file is 2026-12-07.
- **Calendar continuity:** Dates are not continuous. Across the 2,167 calendar days from first to last observed date, 125 dates have no record in any market. Some gaps may reflect non-reporting, holidays or closures; the file does not explain why. The longest interval between observed dates anywhere in the file is 30 days (2022-05-03 to 2022-06-02).

### Records by year and month

Counts below are **records**, not unique dates. The month counts reveal the reported month-to-month volume without treating missing dates as invented observations.

| Year | Jan | Feb | Mar | Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec | Total |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2021 | 75 | 18 | 61 | 28 | 60 | 73 | 66 | 71 | 84 | 108 | 103 | 97 | 844 |
| 2022 | 99 | 93 | 98 | 82 | 3 | 56 | 91 | 116 | 118 | 119 | 119 | 114 | 1,108 |
| 2023 | 113 | 110 | 110 | 123 | 129 | 124 | 27 | 65 | 92 | 98 | 88 | 99 | 1,178 |
| 2024 | 100 | 110 | 116 | 104 | 115 | 120 | 126 | 109 | 109 | 117 | 106 | 116 | 1,348 |
| 2025 | 103 | 97 | 122 | 117 | 104 | 82 | 84 | 102 | 81 | 78 | 95 | 98 | 1,163 |
| 2026 | 94 | 78 | 84 | 149 | 130 | 120 | 121 | 197 | 199 | 198 | 202 | 45 | 1,617 |

## HarvestIQ target coverage

The file matches the stated filters: **7,258 Telangana Tomato records** and **7,258 Hyderabad-district Tomato records**. There are no other states, districts or commodities in the file.

### Market labels and record counts

| Market value exactly as supplied | Records |
|---|---:|
| Alwal,RBZ | 114 |
| Bowenpally | 1,425 |
| Bowenpally APMC | 524 |
| Erragadda(Rythu Bazar) | 460 |
| Gaddiannaram APMC | 42 |
| Gudimalkapur | 1,450 |
| Gudimalkapur APMC | 364 |
| Hyderabad (F&V) APMC | 142 |
| L B Nagar | 1,169 |
| L B Nagar APMC | 46 |
| Mahboob Manison | 959 |
| Mahboob Manison APMC | 224 |
| RYTHU BAZAR ERRAGADDA | 108 |
| RYTHU BAZAR FALAKNUMA | 113 |
| RYTHU BAZAR MEHDIPATNAM | 118 |
| **Total** | **7,258** |

Bowenpally is present under two separate labels: **Bowenpally** (1,425 records) and **Bowenpally APMC** (524 records). They should not be merged without confirming that the source treats these labels as the same market. The first label has records from 2021-01-01 through 2025-11-05 and none in 2026; the APMC label has records from 2025-11-01 through 2026-12-07. The first series has 345 calendar dates without a record within its own observed span, including a longest gap of 67 days (2025-06-03 to 2025-08-09). The second label has 375 unique dates across its span and gaps as well.

### Records by market and year

| Market | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| Alwal,RBZ | 0 | 0 | 0 | 0 | 0 | 114 | 114 |
| Bowenpally | 325 | 291 | 293 | 308 | 208 | 0 | 1,425 |
| Bowenpally APMC | 0 | 0 | 0 | 0 | 71 | 453 | 524 |
| Erragadda(Rythu Bazar) | 66 | 132 | 96 | 134 | 32 | 0 | 460 |
| Gaddiannaram APMC | 0 | 0 | 0 | 0 | 0 | 42 | 42 |
| Gudimalkapur | 261 | 292 | 283 | 336 | 278 | 0 | 1,450 |
| Gudimalkapur APMC | 0 | 0 | 0 | 0 | 57 | 307 | 364 |
| Hyderabad (F&V) APMC | 0 | 0 | 0 | 0 | 46 | 96 | 142 |
| L B Nagar | 192 | 270 | 214 | 285 | 208 | 0 | 1,169 |
| L B Nagar APMC | 0 | 0 | 0 | 0 | 0 | 46 | 46 |
| Mahboob Manison | 0 | 123 | 292 | 285 | 259 | 0 | 959 |
| Mahboob Manison APMC | 0 | 0 | 0 | 0 | 4 | 220 | 224 |
| RYTHU BAZAR ERRAGADDA | 0 | 0 | 0 | 0 | 0 | 108 | 108 |
| RYTHU BAZAR FALAKNUMA | 0 | 0 | 0 | 0 | 0 | 113 | 113 |
| RYTHU BAZAR MEHDIPATNAM | 0 | 0 | 0 | 0 | 0 | 118 | 118 |
| **Total** | **844** | **1,108** | **1,178** | **1,348** | **1,163** | **1,617** | **7,258** |

### Varieties and grades

| Variety | Records |
|---|---:|
| Deshi | 6,036 |
| Hybrid | 54 |
| Local | 85 |
| Other | 156 |
| Tomato | 927 |

Grade values and record counts: FAQ 5,917; Grade B 358; Local 349; Grade A 230; Medium 209; Non-FAQ 194; Grade Range-1 1.

## Data quality

### Missing values and numeric validity

- Missing values: **0 in every column**.
- Non-numeric/missing price values after numeric conversion: **0** for each of Min_Price, Max_Price and Modal_Price.
- Zero prices: **0** in each price column.
- Negative prices: **0** in each price column.
- Minimum > modal: **0** rows.
- Modal > maximum: **0** rows.
- Minimum > maximum: **0** rows.

Observed price ranges in the file (unit not stated): Min_Price 8–80,000; Modal_Price 16–160,000; Max_Price 32–320,000.

### Duplicates and suspicious prices

- Exact duplicate rows: **0**.
- Potential duplicate market-date-commodity-variety-grade keys: **4 duplicate rows beyond the first**, across four keys, using the fields Arrival_Date, State, District, Market, Commodity, Variety and Grade. Each key has different price values. These were retained and not silently removed.
  - 2025-02-17, Mahboob Manison, Deshi, FAQ: price ranges 600–1,000 (modal 800) and 480–600 (modal 540).
  - 2025-12-09, Gudimalkapur APMC, Local, Grade A: 8–32 (modal 16) and 80,000–320,000 (modal 160,000).
  - 2026-09-01, RYTHU BAZAR ERRAGADDA, Deshi, Grade A: 2,100–2,100 (modal 2,100) and 1,900–2,100 (modal 1,990.6).
  - 2026-09-24, RYTHU BAZAR ERRAGADDA, Deshi, Grade A: 1,800–1,800 (modal 1,800) and 1,800–1,900 (modal 1,850).
- An exploratory Tukey IQR screen on Modal_Price (Q1=800, Q3=2,000; upper fence=3,800) flags **255 records**. This is a review flag, not proof of invalidity; none were removed.
- **Four modal prices exceed 10,000**: three records at 10,400 in Mahboob Manison on 2023-07-26 through 2023-07-28, and one 160,000 in Gudimalkapur APMC on 2025-12-09. The 160,000 row is especially suspicious because a same-key record that day has modal 16. Verify against source records before training.

### Price unit

The file contains price columns but no unit field, explanatory workbook sheet, title/metadata row, or embedded note stating a unit. **The price unit is not explicitly documented in this file.** Do not label these values ₹/quintal or convert them until verified against the official resource metadata or source documentation.

## Suitability for HarvestIQ

| Use case | Assessment | Reason |
|---|---|---|
| A. Historical Tomato Market Price Forecasting | **Partially Suitable** | It contains 7,258 daily market-level Tomato rows spanning six years and 2,042 unique dates. However, dates have 125 calendar-day gaps across the full span, some months are very sparse (e.g. 3 rows in May 2022), market series have longer gaps, duplicate keys conflict, outliers require review, and the unit is undocumented in the file. Suitable for exploratory analysis after provenance/unit verification and explicit handling of gaps/duplicates; not clean training input as-is. |
| B. Telangana Tomato Market Analysis | **Partially Suitable** | All rows are Telangana, Hyderabad district, Tomato, across 15 market labels with no blank fields. Market names are inconsistently represented across old and new labels, dates and prices need validation, and the price unit is not specified in the file. Suitable for descriptive counts/trend exploration with those limitations; monetary interpretation needs unit confirmation. |
| C. Bowenpally-specific Tomato Price Forecasting | **Partially Suitable** | Bowenpally has 1,425 rows (2021–2025) and Bowenpally APMC has 524 rows (late 2025–2026), but they are separate labels and cannot be assumed to be the same continuous series. The Bowenpally label itself has a 67-day gap and no 2026 rows. Confirm market identity, duplicates, unit, and data gaps before any model training. |

## Remaining limitations and handling

1. The original CSV has been preserved; inspection used a separate in-memory pandas dataframe and did not alter source rows.
2. No price unit is asserted because the file does not state one.
3. No missing dates, duplicate keys, unusual prices or source rows were imputed, corrected or deleted.
4. The applied query filters are user-provided context; the CSV itself has no download manifest or API query metadata proving those filters or source version.
5. The workbook-specific Bowenpally and Telangana completeness cannot be inferred from the requested date range. This audit reports only dates and records actually present in the file.
6. No model training, database import or application-code change was performed.

## Conclusion

This file **does contain real multi-year records** for Telangana Tomato from 2021-01-01 to 2026-12-07, including market-level rows for Bowenpally. It is a useful candidate dataset for HarvestIQ, but is **not yet ready for model training**: verify the price unit, investigate conflicting duplicate keys and extreme prices, and decide how to handle the long/uneven market-specific reporting gaps. Keep `Bowenpally` and `Bowenpally APMC` distinct until the source confirms their relationship.
