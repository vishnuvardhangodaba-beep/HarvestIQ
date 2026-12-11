# AGMARKNET Tomato Market Dataset Audit

**Audit date:** 2026-12-08<br>
**Input:** `data/raw/agmarknet_market_prices.csv` (read-only; original contents not modified)<br>
**Method:** Python 3.13.7, Pandas 3.1.2; `read_csv(..., dtype_backend="numpy_nullable")`.

## Executive summary

The file has **12,445 rows and 10 columns**. It is a one-day snapshot: every parseable arrival date is **2026-12-08**, with **1 unique date** and 0 unparseable dates. It contains 28 states, 204 commodities, and 1172 markets.

**This file is not suitable for training a time-series market-price forecasting model.** It contains no historical sequence, no temporal train/test period, and no day-to-day variation. It is suitable for checking the ingestion pipeline and for descriptive analysis of the single snapshot only. A historical, multi-date source is required before model training.

## File shape, fields, and types

| Column | Pandas dtype |
|---|---|
| `State` | `string` |
| `District` | `string` |
| `Market` | `string` |
| `Commodity` | `string` |
| `Variety` | `string` |
| `Grade` | `string` |
| `Arrival_Date` | `string` |
| `Min_x0020_Price` | `Float64` |
| `Max_x0020_Price` | `Float64` |
| `Modal_x0020_Price` | `Float64` |

Price headers are exported with encoded spaces (`Min_x0020_Price`, etc.). `Arrival_Date` is a string in day/month/year format and was parsed as day-first. The CSV has no explicit currency or price-unit column; do not assume the unit from numeric values alone. Verify the official export metadata before modeling.

## Missing values and duplicates

No missing values were found in any column. Exact duplicate rows: **0**. Duplicate rows by the natural key Arrival_Date + State + District + Market + Commodity + Variety + Grade: **0**.

| Column | Missing values |
|---|---:|
| `State` | 0 |
| `District` | 0 |
| `Market` | 0 |
| `Commodity` | 0 |
| `Variety` | 0 |
| `Grade` | 0 |
| `Arrival_Date` | 0 |
| `Min_x0020_Price` | 0 |
| `Max_x0020_Price` | 0 |
| `Modal_x0020_Price` | 0 |

## Date coverage

| Measure | Result |
|---|---|
| Earliest parsed arrival date | 2026-12-08 |
| Latest parsed arrival date | 2026-12-08 |
| Unique parsed dates | 1 |
| Unparseable dates | 0 |

## Record counts by geography and product

There are 28 states, 204 commodities, and 1172 market names in this file. Complete per-value record counts are available in these generated tables: [state counts](../data/processed/market_record_counts_by_state.csv), [commodity counts](../data/processed/market_record_counts_by_commodity.csv), and [market counts](../data/processed/market_record_counts_by_market.csv).

### Records by state

| State | Records |
|---|---:|
| Tamil Nadu | 7081 |
| Madhya Pradesh | 607 |
| Keralam | 534 |
| Gujarat | 483 |
| Maharashtra | 444 |
| Haryana | 441 |
| Punjab | 412 |
| Himachal Pradesh | 346 |
| Karnataka | 297 |
| Andhra Pradesh | 288 |
| Uttar Pradesh | 268 |
| Odisha | 247 |
| Telangana | 161 |
| Uttarakhand | 150 |
| Rajasthan | 126 |
| West Bengal | 101 |
| Jammu and Kashmir | 81 |
| Bihar | 72 |
| Assam | 64 |
| Chattisgarh | 63 |
| Andaman and Nicobar | 44 |
| Tripura | 43 |
| Meghalaya | 28 |
| Chandigarh | 22 |
| Manipur | 16 |
| Goa | 13 |
| Nagaland | 11 |
| Pondicherry | 2 |

### Top 20 commodities by record count

| Commodity | Records |
|---|---:|
| Tomato | 426 |
| Brinjal | 395 |
| Onion | 385 |
| Potato | 375 |
| Green Chilli | 342 |
| Banana | 315 |
| Cauliflower | 310 |
| Cabbage | 308 |
| Bhindi(Ladies Finger) | 290 |
| Bottle gourd | 289 |
| Raddish | 274 |
| Carrot | 272 |
| Bitter gourd | 265 |
| Pumpkin | 263 |
| Paddy(Common) | 251 |
| Banana - Green | 213 |
| Cucumbar(Kheera) | 209 |
| Ginger(Green) | 207 |
| Coriander(Leaves) | 206 |
| Snakeguard | 200 |

### Top 20 markets by record count

| Market | Records |
|---|---:|
| Anna nagar(Uzhavar Sandhai ) | 67 |
| Hosur(Uzhavar Sandhai ) | 66 |
| Tiruvannamalai(Uzhavar Sandhai ) | 65 |
| RSPuram(Uzhavar Sandhai ) | 65 |
| Thathakapatti(Uzhavar Sandhai ) | 62 |
| Sooramangalam(Uzhavar Sandhai ) | 61 |
| KKNagar(Uzhavar Sandhai ) | 61 |
| Kahithapattarai(Uzhavar Sandhai ) | 61 |
| APMC Pune  | 60 |
| Theni(Uzhavar Sandhai ) | 59 |
| Hasthampatti(Uzhavar Sandhai ) | 59 |
| Chokkikulam(Uzhavar Sandhai ) | 59 |
| Anaiyur(Uzhavar Sandhai ) | 58 |
| Ammapet(Uzhavar Sandhai ) | 58 |
| Namakkal(Uzhavar Sandhai ) | 57 |
| Katpadi (Uzhavar Sandhai ) | 57 |
| Mettupalayam(Uzhavar Sandhai ) | 57 |
| Ranipettai(Uzhavar Sandhai ) | 56 |
| Vellore RM | 56 |
| Jameenrayapettai(Uzhavar Sandhai ) | 55 |

## Telangana Tomato subset

Matched `State` case-insensitively to Telangana and `Commodity` to Tomato/Tomatoes. **10 rows** match. The complete unmodified source rows for this subset are also saved as [telangana_tomato_records.csv](../data/processed/telangana_tomato_records.csv).

| State | District | Market | Commodity | Variety | Grade | Arrival date | Min price | Max price | Modal price |
|---|---|---|---|---|---|---|---:|---:|---:|
| Telangana | Siddipet | Vantamamidi APMC | Tomato | Tomato | Local | 08/12/2026 | 900.0 | 900.0 | 900.0 |
| Telangana | Hyderabad | RYTHU BAZAR FALAKNUMA | Tomato | Tomato | Local | 08/12/2026 | 1900.0 | 1900.0 | 1900.0 |
| Telangana | Ranga Reddy | Shankarapally APMC | Tomato | Local | Local | 08/12/2026 | 1500.0 | 2000.0 | 1750.0 |
| Telangana | Ranga Reddy | Vanasthalipuram,RBZ | Tomato | Other | Grade A | 08/12/2026 | 1900.0 | 1900.0 | 1900.0 |
| Telangana | Ranga Reddy | Saroornagar,RBZ | Tomato | Other | Medium | 08/12/2026 | 1900.0 | 1900.0 | 1900.0 |
| Telangana | Hyderabad | RYTHU BAZAR ERRAGADDA | Tomato | Deshi | Grade A | 08/12/2026 | 1900.0 | 1900.0 | 1900.0 |
| Telangana | Khammam | Pavilion Ground,Khammam,RBZ | Tomato | Deshi | FAQ | 08/12/2026 | 3000.0 | 3000.0 | 3000.0 |
| Telangana | Mahbubnagar | Mahabubnagar(Rythu Bazar) | Tomato | Deshi | Local | 08/12/2026 | 3000.0 | 3000.0 | 3000.0 |
| Telangana | Adilabad | Adilabad (Rythu Bazar) | Tomato | Local | Local | 08/12/2026 | 2500.0 | 3000.0 | 2500.0 |
| Telangana | Khammam | Sattupalli (Ramalayam),RBZ | Tomato | Tomato | FAQ | 08/12/2026 | 3400.0 | 3400.0 | 3400.0 |

**Bowenpally:** no matching record appears in this snapshot. This does not establish that the market lacks a historical series; it is absent from this file's one-day Telangana Tomato subset.

## Price field quality

Pandas inferred the three price columns as numeric. The checks below count null/non-numeric values, negative values, zeros, range, and consistency of min/max/modal bounds.

| Price field | Numeric dtype | Missing/non-numeric | Negative | Zero | Minimum observed | Maximum observed |
|---|---:|---:|---:|---:|---:|---:|
| `Min_x0020_Price` | True | 0 | 0 | 0 | 0.01 | 220000.0 |
| `Max_x0020_Price` | True | 0 | 0 | 0 | 0.01 | 380000.0 |
| `Modal_x0020_Price` | True | 0 | 0 | 0 | 0.01 | 300000.0 |

Rows with `min_price > max_price`: **0**. Rows with `modal_price` outside the recorded min/max band: **0**. These mechanical checks pass for all rows.

The numeric range spans very different commodities and units are absent, so high values cannot be called errors solely by magnitude. 15 rows have at least one price field above 100,000 and 6 rows have at least one price field below 1. These are review flags, not deletions; validate them against their commodity, variety, grade, and source unit before modeling.

## ML readiness and next step

- **Forecasting readiness: not ready.** One unique date cannot support lag features, seasonality analysis, a chronological validation split, or an out-of-time test.
- **Telangana Tomato coverage:** 10 rows across 10 markets, all for one date. Bowenpally is absent.
- **Next data needed:** an authentic historical export with multiple years of arrival dates for Tomato across Bowenpally and other Telangana markets, including stable date/state/district/market/variety and price fields. Confirm currency/unit in source metadata. Preserve non-reporting market days as missing observations; do not invent prices or fill dates.
- **Do not train from this snapshot.** Use it to validate CSV parsing only; combine with a verified historical archive before forecasting.

## Audit artifacts

- Full record counts: [by state](../data/processed/market_record_counts_by_state.csv), [by commodity](../data/processed/market_record_counts_by_commodity.csv), [by market](../data/processed/market_record_counts_by_market.csv).
- All 10 matching Telangana Tomato rows: [CSV subset](../data/processed/telangana_tomato_records.csv).
