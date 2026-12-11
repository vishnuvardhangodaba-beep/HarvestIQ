# Tomato Market Exploratory Data Analysis and Data Quality Report

**Analysis date:** 2026-12-08<br>
**Source:** `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv`<br>
**SHA-256:** `5e1c844291cbde071bddfaec07706380ace43be637fbd9605509eea564298ba2`<br>
**Scope:** Read-only Pandas analysis of this historical CSV only. `data/raw/agmarknet_market_prices.csv` is a separate one-day national snapshot and was excluded. No source records were corrected, removed, filled, merged, or imported. Price unit remains unverified.

## 1. Dataset overview

- **Records:** 7,258; **columns:** 11.
- **Date range:** 2021-01-01 to 2026-12-07; **unique arrival dates:** 2,042.
- **Unique market labels:** 15.
- All records are Telangana, Hyderabad district, Tomato.
- The CSV contains no data dictionary; descriptions below reflect the actual contents and note where code/category meanings are not supplied.

| Column | What it represents | Observed contents / limits |
|---|---|---|
| Arrival_Date | Reported arrival date; day-first parsing used for analysis. | Text in raw CSV; all rows parse. |
| Commodity | Commodity label. | Tomato in all rows. |
| Commodity_Code | Commodity identifier. | 78 in all rows; source codebook not supplied. |
| District | District label. | Hyderabad in all rows. |
| Grade | Reported grade category. | Seven distinct labels; definitions not supplied. |
| Market | Market/mandi label. | 15 exact labels; preserved as supplied. |
| Max_Price | Reported maximum price value. | Numeric; unit not documented. |
| Min_Price | Reported minimum price value. | Numeric; unit not documented. |
| Modal_Price | Reported modal price value. | Numeric; unit not documented. |
| State | State label. | Telangana in all rows. |
| Variety | Reported variety label. | Five distinct labels; definitions not supplied. |

## 2. Time-based analysis

### Records per year

| Year | Records |
|---|---|
| 2021 | 844 |
| 2022 | 1108 |
| 2023 | 1178 |
| 2024 | 1348 |
| 2025 | 1163 |
| 2026 | 1617 |

### Records by month and year

| Month | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|
| Jan | 75 | 99 | 113 | 100 | 103 | 94 |
| Feb | 18 | 93 | 110 | 110 | 97 | 78 |
| Mar | 61 | 98 | 110 | 116 | 122 | 84 |
| Apr | 28 | 82 | 123 | 104 | 117 | 149 |
| May | 60 | 3 | 129 | 115 | 104 | 130 |
| Jun | 73 | 56 | 124 | 120 | 82 | 120 |
| Jul | 66 | 91 | 27 | 126 | 84 | 121 |
| Aug | 71 | 116 | 65 | 109 | 102 | 197 |
| Sep | 84 | 118 | 92 | 109 | 81 | 199 |
| Oct | 108 | 119 | 98 | 117 | 78 | 198 |
| Nov | 103 | 119 | 88 | 106 | 95 | 202 |
| Dec | 97 | 114 | 99 | 116 | 98 | 45 |

### Records per year-month

A zero means the source file has no rows for that month. No missing dates or values were filled.

| Year-month | Records |
|---|---|
| 2021-01 | 75 |
| 2021-02 | 18 |
| 2021-03 | 61 |
| 2021-04 | 28 |
| 2021-05 | 60 |
| 2021-06 | 73 |
| 2021-07 | 66 |
| 2021-08 | 71 |
| 2021-09 | 84 |
| 2021-10 | 108 |
| 2021-11 | 103 |
| 2021-12 | 97 |
| 2022-01 | 99 |
| 2022-02 | 93 |
| 2022-03 | 98 |
| 2022-04 | 82 |
| 2022-05 | 3 |
| 2022-06 | 56 |
| 2022-07 | 91 |
| 2022-08 | 116 |
| 2022-09 | 118 |
| 2022-10 | 119 |
| 2022-11 | 119 |
| 2022-12 | 114 |
| 2023-01 | 113 |
| 2023-02 | 110 |
| 2023-03 | 110 |
| 2023-04 | 123 |
| 2023-05 | 129 |
| 2023-06 | 124 |
| 2023-07 | 27 |
| 2023-08 | 65 |
| 2023-09 | 92 |
| 2023-10 | 98 |
| 2023-11 | 88 |
| 2023-12 | 99 |
| 2024-01 | 100 |
| 2024-02 | 110 |
| 2024-03 | 116 |
| 2024-04 | 104 |
| 2024-05 | 115 |
| 2024-06 | 120 |
| 2024-07 | 126 |
| 2024-08 | 109 |
| 2024-09 | 109 |
| 2024-10 | 117 |
| 2024-11 | 106 |
| 2024-12 | 116 |
| 2025-01 | 103 |
| 2025-02 | 97 |
| 2025-03 | 122 |
| 2025-04 | 117 |
| 2025-05 | 104 |
| 2025-06 | 82 |
| 2025-07 | 84 |
| 2025-08 | 102 |
| 2025-09 | 81 |
| 2025-10 | 78 |
| 2025-11 | 95 |
| 2025-12 | 98 |
| 2026-01 | 94 |
| 2026-02 | 78 |
| 2026-03 | 84 |
| 2026-04 | 149 |
| 2026-05 | 130 |
| 2026-06 | 120 |
| 2026-07 | 121 |
| 2026-08 | 197 |
| 2026-09 | 199 |
| 2026-10 | 198 |
| 2026-11 | 202 |
| 2026-12 | 45 |

### Date coverage

The dataset contains 2,042 observed dates out of 2,167 calendar dates in its total span. **125 dates have no record in any market**. The maximum separation between adjacent observed dates is 30 calendar days.

Longest global gaps by missing days:

| Unobserved days | Previous observed date | Next observed date |
|---|---|---|
| 29 | 2022-05-03 | 2022-06-02 |
| 8 | 2023-07-28 | 2023-08-06 |
| 5 | 2021-02-15 | 2021-02-21 |
| 5 | 2021-02-09 | 2021-02-15 |
| 5 | 2021-02-03 | 2021-02-09 |
| 2 | 2026-02-14 | 2026-02-17 |
| 2 | 2023-11-11 | 2023-11-14 |
| 2 | 2023-08-14 | 2023-08-17 |
| 2 | 2022-06-04 | 2022-06-07 |
| 2 | 2021-04-16 | 2021-04-19 |

## 3. Market analysis

### Records and modal-price distribution by exact market label

All price values use the source scale; unit is unverified.

| Market label | Records | Unique dates | First date | Last date | No-record days in span | Modal mean | Modal median | Modal min | Modal max |
|---|---|---|---|---|---|---|---|---|---|
| Gudimalkapur | 1450 | 1450 | 2021-01-02 | 2025-11-05 | 319 | 1,192.69 | 900.00 | 300.00 | 7,000.00 |
| Bowenpally | 1425 | 1425 | 2021-01-01 | 2025-11-05 | 345 | 1,448.39 | 1,100.00 | 300.00 | 7,100.00 |
| L B Nagar | 1169 | 1169 | 2021-01-04 | 2025-09-04 | 536 | 1,488.13 | 1,200.00 | 250.00 | 5,800.00 |
| Mahboob Manison | 959 | 957 | 2022-08-04 | 2025-11-05 | 233 | 1,832.90 | 1,400.00 | 360.00 | 10,400.00 |
| Bowenpally APMC | 524 | 375 | 2025-11-01 | 2026-12-07 | 27 | 1,559.73 | 1,500.00 | 500.00 | 3,600.00 |
| Erragadda(Rythu Bazar) | 460 | 460 | 2021-09-22 | 2025-07-05 | 923 | 2,429.13 | 1,900.00 | 800.00 | 7,100.00 |
| Gudimalkapur APMC | 364 | 363 | 2025-11-01 | 2026-12-07 | 39 | 1,710.48 | 1,200.00 | 16.00 | 160,000.00 |
| Mahboob Manison APMC | 224 | 224 | 2025-11-01 | 2026-12-07 | 178 | 1,669.87 | 1,600.00 | 700.00 | 3,600.00 |
| Hyderabad (F&V) APMC | 142 | 142 | 2025-11-08 | 2026-05-05 | 37 | 1,489.93 | 1,225.00 | 300.00 | 4,000.00 |
| RYTHU BAZAR MEHDIPATNAM | 118 | 118 | 2026-07-24 | 2026-12-07 | 19 | 2,051.69 | 1,900.00 | 1,300.00 | 3,300.00 |
| Alwal,RBZ | 114 | 114 | 2026-08-03 | 2026-12-07 | 13 | 2,100.88 | 2,100.00 | 1,300.00 | 3,300.00 |
| RYTHU BAZAR FALAKNUMA | 113 | 113 | 2026-07-23 | 2026-12-07 | 25 | 2,113.27 | 2,100.00 | 1,300.00 | 3,300.00 |
| RYTHU BAZAR ERRAGADDA | 108 | 106 | 2026-07-23 | 2026-12-07 | 32 | 2,087.41 | 1,945.30 | 1,300.00 | 3,900.00 |
| L B Nagar APMC | 46 | 46 | 2026-05-18 | 2026-07-06 | 4 | 1,900.00 | 2,000.00 | 1,200.00 | 3,000.00 |
| Gaddiannaram APMC | 42 | 42 | 2026-03-27 | 2026-05-18 | 11 | 1,247.62 | 1,600.00 | 600.00 | 2,000.00 |

### Bowenpally and Bowenpally APMC

- `Bowenpally` has 1,425 records; `Bowenpally APMC` has 524. Their date spans overlap on 5 dates, with matching variety/grade/price tuples on 5 overlapping dates. This overlap is not official evidence of market identity. The labels remain separate.
- `Gudimalkapur` has 1,450 records; `Gudimalkapur APMC` has 364. Their date spans overlap on 5 dates, with matching variety/grade/price tuples on 5 overlapping dates. This overlap is not official evidence of market identity. The labels remain separate.
- `L B Nagar` has 1,169 records; `L B Nagar APMC` has 46. Their date spans overlap on 0 dates, with matching variety/grade/price tuples on 0 overlapping dates. This overlap is not official evidence of market identity. The labels remain separate.
- `Mahboob Manison` has 959 records; `Mahboob Manison APMC` has 224. Their date spans overlap on 4 dates, with matching variety/grade/price tuples on 4 overlapping dates. This overlap is not official evidence of market identity. The labels remain separate.
- `Erragadda(Rythu Bazar)` has 460 records; `RYTHU BAZAR ERRAGADDA` has 108. Their date spans overlap on 0 dates, with matching variety/grade/price tuples on 0 overlapping dates. This overlap is not official evidence of market identity. The labels remain separate.

Similar name variants are not merged.

### Market-specific date gaps

| Market | Unique dates | Longest gap days | Previous date | Next date |
|---|---|---|---|---|
| Mahboob Manison APMC | 224 | 146 | 2025-11-05 | 2026-04-01 |
| Bowenpally | 1425 | 66 | 2025-06-03 | 2025-08-09 |
| Erragadda(Rythu Bazar) | 460 | 58 | 2022-04-04 | 2022-06-02 |
| Gudimalkapur | 1450 | 48 | 2023-06-30 | 2023-08-18 |
| L B Nagar | 1169 | 46 | 2022-05-02 | 2022-06-18 |
| Mahboob Manison | 957 | 19 | 2023-03-15 | 2023-04-04 |
| Gaddiannaram APMC | 42 | 3 | 2026-05-13 | 2026-05-17 |
| RYTHU BAZAR FALAKNUMA | 113 | 3 | 2026-09-02 | 2026-09-06 |
| RYTHU BAZAR ERRAGADDA | 106 | 3 | 2026-07-23 | 2026-07-27 |
| Alwal,RBZ | 114 | 3 | 2026-11-29 | 2026-12-03 |
| Hyderabad (F&V) APMC | 142 | 3 | 2026-01-14 | 2026-01-18 |
| Gudimalkapur APMC | 363 | 2 | 2025-12-12 | 2025-12-15 |
| Bowenpally APMC | 375 | 2 | 2026-02-14 | 2026-02-17 |
| L B Nagar APMC | 46 | 2 | 2026-06-06 | 2026-06-09 |
| RYTHU BAZAR MEHDIPATNAM | 118 | 1 | 2026-07-27 | 2026-07-29 |

### Price summaries within each market

Each market remains independent.

| Field | Market | N | Mean | Median | Minimum | Maximum |
|---|---|---|---|---|---|---|
| Min_Price | Alwal,RBZ | 114 | 2,100.88 | 2,100.00 | 1,300.00 | 3,300.00 |
| Min_Price | Bowenpally | 1425 | 515.68 | 400.00 | 100.00 | 3,000.00 |
| Min_Price | Bowenpally APMC | 524 | 565.55 | 400.00 | 300.00 | 1,500.00 |
| Min_Price | Erragadda(Rythu Bazar) | 460 | 2,429.13 | 1,900.00 | 800.00 | 7,100.00 |
| Min_Price | Gaddiannaram APMC | 42 | 923.81 | 1,200.00 | 400.00 | 1,600.00 |
| Min_Price | Gudimalkapur | 1450 | 611.31 | 500.00 | 200.00 | 3,500.00 |
| Min_Price | Gudimalkapur APMC | 364 | 887.66 | 600.00 | 8.00 | 80,000.00 |
| Min_Price | Hyderabad (F&V) APMC | 142 | 1,188.31 | 1,000.00 | 200.00 | 3,200.00 |
| Min_Price | L B Nagar | 1169 | 1,092.51 | 1,000.00 | 200.00 | 4,800.00 |
| Min_Price | L B Nagar APMC | 46 | 1,243.48 | 1,200.00 | 800.00 | 1,600.00 |
| Min_Price | Mahboob Manison | 959 | 1,456.94 | 1,200.00 | 300.00 | 9,600.00 |
| Min_Price | Mahboob Manison APMC | 224 | 1,354.91 | 1,200.00 | 600.00 | 3,200.00 |
| Min_Price | RYTHU BAZAR ERRAGADDA | 108 | 2,086.11 | 1,900.00 | 1,300.00 | 3,900.00 |
| Min_Price | RYTHU BAZAR FALAKNUMA | 113 | 2,113.27 | 2,100.00 | 1,300.00 | 3,300.00 |
| Min_Price | RYTHU BAZAR MEHDIPATNAM | 118 | 2,051.69 | 1,900.00 | 1,300.00 | 3,300.00 |
| Max_Price | Alwal,RBZ | 114 | 2,100.88 | 2,100.00 | 1,300.00 | 3,300.00 |
| Max_Price | Bowenpally | 1425 | 1,830.95 | 1,400.00 | 400.00 | 8,800.00 |
| Max_Price | Bowenpally APMC | 524 | 1,976.81 | 2,000.00 | 600.00 | 4,800.00 |
| Max_Price | Erragadda(Rythu Bazar) | 460 | 2,429.13 | 1,900.00 | 800.00 | 7,100.00 |
| Max_Price | Gaddiannaram APMC | 42 | 1,609.52 | 2,000.00 | 800.00 | 2,400.00 |
| Max_Price | Gudimalkapur | 1450 | 2,059.22 | 1,600.00 | 400.00 | 9,200.00 |
| Max_Price | Gudimalkapur APMC | 364 | 3,019.87 | 2,000.00 | 32.00 | 320,000.00 |
| Max_Price | Hyderabad (F&V) APMC | 142 | 1,807.75 | 1,550.00 | 400.00 | 4,800.00 |
| Max_Price | L B Nagar | 1169 | 1,923.40 | 1,600.00 | 300.00 | 7,200.00 |
| Max_Price | L B Nagar APMC | 46 | 2,604.35 | 2,800.00 | 1,600.00 | 4,000.00 |
| Max_Price | Mahboob Manison | 959 | 2,204.03 | 1,600.00 | 400.00 | 11,200.00 |
| Max_Price | Mahboob Manison APMC | 224 | 1,980.36 | 2,000.00 | 800.00 | 4,000.00 |
| Max_Price | RYTHU BAZAR ERRAGADDA | 108 | 2,088.89 | 2,000.00 | 1,300.00 | 3,900.00 |
| Max_Price | RYTHU BAZAR FALAKNUMA | 113 | 2,113.27 | 2,100.00 | 1,300.00 | 3,300.00 |
| Max_Price | RYTHU BAZAR MEHDIPATNAM | 118 | 2,051.69 | 1,900.00 | 1,300.00 | 3,300.00 |
| Modal_Price | Alwal,RBZ | 114 | 2,100.88 | 2,100.00 | 1,300.00 | 3,300.00 |
| Modal_Price | Bowenpally | 1425 | 1,448.39 | 1,100.00 | 300.00 | 7,100.00 |
| Modal_Price | Bowenpally APMC | 524 | 1,559.73 | 1,500.00 | 500.00 | 3,600.00 |
| Modal_Price | Erragadda(Rythu Bazar) | 460 | 2,429.13 | 1,900.00 | 800.00 | 7,100.00 |
| Modal_Price | Gaddiannaram APMC | 42 | 1,247.62 | 1,600.00 | 600.00 | 2,000.00 |
| Modal_Price | Gudimalkapur | 1450 | 1,192.69 | 900.00 | 300.00 | 7,000.00 |
| Modal_Price | Gudimalkapur APMC | 364 | 1,710.48 | 1,200.00 | 16.00 | 160,000.00 |
| Modal_Price | Hyderabad (F&V) APMC | 142 | 1,489.93 | 1,225.00 | 300.00 | 4,000.00 |
| Modal_Price | L B Nagar | 1169 | 1,488.13 | 1,200.00 | 250.00 | 5,800.00 |
| Modal_Price | L B Nagar APMC | 46 | 1,900.00 | 2,000.00 | 1,200.00 | 3,000.00 |
| Modal_Price | Mahboob Manison | 959 | 1,832.90 | 1,400.00 | 360.00 | 10,400.00 |
| Modal_Price | Mahboob Manison APMC | 224 | 1,669.87 | 1,600.00 | 700.00 | 3,600.00 |
| Modal_Price | RYTHU BAZAR ERRAGADDA | 108 | 2,087.41 | 1,945.30 | 1,300.00 | 3,900.00 |
| Modal_Price | RYTHU BAZAR FALAKNUMA | 113 | 2,113.27 | 2,100.00 | 1,300.00 | 3,300.00 |
| Modal_Price | RYTHU BAZAR MEHDIPATNAM | 118 | 2,051.69 | 1,900.00 | 1,300.00 | 3,300.00 |

## 4. Price analysis

### Overall price distribution

| Field | N | Mean | Median | Minimum | Maximum | Q1 | Q3 | Lower fence | Upper fence | Below fence | Above fence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Min_Price | 7258 | 1,039.74 | 800.00 | 8.00 | 80,000.00 | 400.00 | 1,300.00 | -950.00 | 2,650.00 | 0 | 403 |
| Max_Price | 7258 | 2,072.64 | 1,600.00 | 32.00 | 320,000.00 | 1,100.00 | 2,700.00 | -1,300.00 | 5,100.00 | 0 | 215 |
| Modal_Price | 7258 | 1,587.12 | 1,300.00 | 16.00 | 160,000.00 | 800.00 | 2,000.00 | -1,000.00 | 3,800.00 | 0 | 255 |

The three price columns parse as numeric. Mean, median, minimum, maximum and quartile values are in the source scale, not a stated currency/unit.

### High and low observations

Tukey 1.5×IQR fences are calculated separately by price field. This is a screening rule, not an error test.

For Modal_Price, the upper fence is 3,800.00; 255 rows exceed it. The 255 flagged rows are listed below by date and market, with source variety/grade and min/modal/max values. No records were removed. None of the three fields has observations below its lower Tukey fence. A simple Modal_Price <200 low-end review marker identifies 1 row(s); it is not a unit-aware cutoff.

#### All high modal-price screen flags

| Date | Market | Rows | Variety / grade: min / modal / max |
|---|---|---|---|
| 2021-11-23 | Bowenpally | 1 | Deshi/FAQ: 800/4000/5600 |
| 2021-11-24 | Bowenpally | 1 | Deshi/FAQ: 1200/4000/5800 |
| 2021-11-25 | Bowenpally | 1 | Deshi/FAQ: 800/5000/6000 |
| 2021-12-06 | Bowenpally | 1 | Deshi/FAQ: 1200/3900/4400 |
| 2021-12-07 | Bowenpally | 1 | Deshi/FAQ: 1200/3900/4400 |
| 2021-12-08 | Bowenpally | 1 | Deshi/FAQ: 800/3900/4400 |
| 2021-12-10 | Bowenpally | 1 | Deshi/FAQ: 1200/4200/4800 |
| 2022-06-11 | Bowenpally | 1 | Deshi/FAQ: 2000/4300/4800 |
| 2022-06-12 | Bowenpally | 1 | Deshi/FAQ: 2000/4300/4800 |
| 2022-06-13 | Bowenpally | 1 | Deshi/FAQ: 2000/4300/4800 |
| 2022-06-15 | Bowenpally | 1 | Deshi/FAQ: 1200/4000/4400 |
| 2022-10-04 | Bowenpally | 1 | Deshi/FAQ: 400/4000/4500 |
| 2023-06-25 | Bowenpally | 1 | Deshi/FAQ: 1200/4750/6000 |
| 2023-06-26 | Bowenpally | 1 | Deshi/FAQ: 1600/5800/7200 |
| 2023-06-27 | Bowenpally | 1 | Deshi/FAQ: 1600/5800/7200 |
| 2023-06-28 | Bowenpally | 1 | Deshi/FAQ: 800/5600/7200 |
| 2023-06-29 | Bowenpally | 1 | Deshi/FAQ: 1500/5100/6400 |
| 2023-06-30 | Bowenpally | 1 | Deshi/FAQ: 2000/7100/8800 |
| 2023-07-20 | Bowenpally | 1 | Deshi/FAQ: 2000/5000/6000 |
| 2024-06-18 | Bowenpally | 1 | Deshi/FAQ: 1200/4000/5200 |
| 2024-06-19 | Bowenpally | 1 | Deshi/FAQ: 1000/5000/6800 |
| 2024-06-21 | Bowenpally | 1 | Deshi/FAQ: 800/4500/6800 |
| 2024-06-22 | Bowenpally | 1 | Deshi/FAQ: 1600/4500/6000 |
| 2024-06-23 | Bowenpally | 1 | Deshi/FAQ: 1600/4200/5600 |
| 2024-06-24 | Bowenpally | 1 | Deshi/FAQ: 1200/4500/5200 |
| 2024-07-13 | Bowenpally | 1 | Deshi/FAQ: 1000/4000/4800 |
| 2024-07-14 | Bowenpally | 1 | Deshi/FAQ: 1200/4000/5200 |
| 2024-07-15 | Bowenpally | 1 | Deshi/FAQ: 1200/4000/5400 |
| 2024-07-16 | Bowenpally | 1 | Deshi/FAQ: 1600/5000/6400 |
| 2024-07-17 | Bowenpally | 1 | Deshi/FAQ: 1200/4500/6200 |
| 2024-07-18 | Bowenpally | 1 | Deshi/FAQ: 1600/5000/6000 |
| 2024-07-19 | Bowenpally | 1 | Deshi/FAQ: 1200/4000/5000 |
| 2024-07-20 | Bowenpally | 1 | Deshi/FAQ: 1200/4000/4800 |
| 2024-09-30 | Bowenpally | 1 | Deshi/FAQ: 800/4800/5200 |
| 2024-10-03 | Bowenpally | 1 | Deshi/FAQ: 1000/5000/6000 |
| 2024-10-04 | Bowenpally | 1 | Deshi/FAQ: 800/5000/7200 |
| 2024-10-05 | Bowenpally | 1 | Deshi/FAQ: 1200/5000/6000 |
| 2024-10-06 | Bowenpally | 1 | Deshi/FAQ: 1200/4500/5600 |
| 2024-10-07 | Bowenpally | 1 | Deshi/FAQ: 800/5000/6000 |
| 2024-10-08 | Bowenpally | 1 | Deshi/FAQ: 1200/5000/6000 |
| 2024-10-14 | Bowenpally | 1 | Deshi/FAQ: 1200/4000/5200 |
| 2024-10-25 | Bowenpally | 1 | Deshi/FAQ: 3000/5000/5500 |
| 2021-10-07 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4200/4200/4200 |
| 2021-10-11 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4400/4400/4400 |
| 2021-10-12 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4000/4000/4000 |
| 2021-11-06 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4000/4000/4000 |
| 2021-11-09 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4200/4200/4200 |
| 2021-11-13 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4200/4200/4200 |
| 2021-11-14 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4200/4200/4200 |
| 2021-11-16 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4600/4600/4600 |
| 2021-11-17 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5000/5000/5000 |
| 2021-11-18 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5000/5000/5000 |
| 2021-11-20 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5000/5000/5000 |
| 2021-11-21 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5000/5000/5000 |
| 2021-11-22 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5000/5000/5000 |
| 2021-11-23 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5800/5800/5800 |
| 2021-11-24 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6000/6000/6000 |
| 2021-11-25 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6200/6200/6200 |
| 2021-12-05 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4000/4000/4000 |
| 2021-12-06 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4600/4600/4600 |
| 2021-12-09 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5000/5000/5000 |
| 2021-12-26 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4200/4200/4200 |
| 2022-06-02 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4600/4600/4600 |
| 2022-06-07 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5800/5800/5800 |
| 2022-06-09 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5800/5800/5800 |
| 2022-06-11 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5000/5000/5000 |
| 2022-06-13 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5000/5000/5000 |
| 2022-06-14 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5400/5400/5400 |
| 2022-06-15 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4600/4600/4600 |
| 2022-06-16 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4600/4600/4600 |
| 2022-09-03 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2022-09-04 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2022-09-05 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2022-09-11 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2022-09-13 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2022-10-03 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2022-10-04 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4700/4700/4700 |
| 2022-10-17 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2023-06-13 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2023-06-14 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2023-06-15 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4100/4100/4100 |
| 2023-06-17 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2023-06-25 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6300/6300/6300 |
| 2023-07-20 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6300/6300/6300 |
| 2023-08-06 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6300/6300/6300 |
| 2023-08-08 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6300/6300/6300 |
| 2023-08-09 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6300/6300/6300 |
| 2023-08-10 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5900/5900/5900 |
| 2023-08-17 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2024-06-04 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2024-06-11 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4700/4700/4700 |
| 2024-06-12 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4700/4700/4700 |
| 2024-06-15 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4700/4700/4700 |
| 2024-06-16 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5700/5700/5700 |
| 2024-06-17 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4700/4700/4700 |
| 2024-06-19 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 7100/7100/7100 |
| 2024-06-22 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6300/6300/6300 |
| 2024-06-23 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5900/5900/5900 |
| 2024-06-24 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5500/5500/5500 |
| 2024-06-27 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-07-01 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-07-02 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-07-03 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-07-04 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-07-06 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4100/4100/4100 |
| 2024-07-09 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-07-10 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-07-13 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5100/5100/5100 |
| 2024-07-20 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5100/5100/5100 |
| 2024-07-22 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5100/5100/5100 |
| 2024-07-24 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4700/4700/4700 |
| 2024-09-19 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2024-09-21 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2024-09-23 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-09-28 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4700/4700/4700 |
| 2024-10-05 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 6300/6300/6300 |
| 2024-10-14 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 5500/5500/5500 |
| 2024-10-15 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4700/4700/4700 |
| 2024-10-19 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4100/4100/4100 |
| 2024-10-23 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 3900/3900/3900 |
| 2024-12-01 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4300/4300/4300 |
| 2024-12-02 | Erragadda(Rythu Bazar) | 1 | Deshi/FAQ: 4100/4100/4100 |
| 2021-11-20 | Gudimalkapur | 1 | Deshi/FAQ: 2500/4000/5500 |
| 2021-11-24 | Gudimalkapur | 1 | Deshi/FAQ: 3500/5000/7000 |
| 2021-11-25 | Gudimalkapur | 1 | Deshi/FAQ: 3000/5000/7000 |
| 2021-12-07 | Gudimalkapur | 1 | Deshi/FAQ: 2000/4000/6000 |
| 2023-06-25 | Gudimalkapur | 1 | Deshi/FAQ: 1600/4600/6400 |
| 2023-06-26 | Gudimalkapur | 1 | Deshi/FAQ: 1600/6000/7200 |
| 2023-06-27 | Gudimalkapur | 1 | Deshi/FAQ: 1600/6200/8000 |
| 2023-06-28 | Gudimalkapur | 1 | Deshi/FAQ: 1200/5000/6000 |
| 2023-06-29 | Gudimalkapur | 1 | Deshi/FAQ: 1600/5600/7600 |
| 2023-06-30 | Gudimalkapur | 1 | Deshi/FAQ: 2400/7000/9200 |
| 2024-06-18 | Gudimalkapur | 1 | Deshi/FAQ: 1600/4200/6800 |
| 2024-06-19 | Gudimalkapur | 1 | Deshi/FAQ: 2000/4500/7200 |
| 2024-06-20 | Gudimalkapur | 1 | Deshi/FAQ: 2000/4000/8800 |
| 2024-06-23 | Gudimalkapur | 1 | Deshi/FAQ: 1200/4000/7200 |
| 2024-06-25 | Gudimalkapur | 1 | Deshi/FAQ: 1600/4000/7200 |
| 2024-07-15 | Gudimalkapur | 1 | Deshi/FAQ: 2000/4800/6000 |
| 2024-07-16 | Gudimalkapur | 1 | Deshi/FAQ: 2000/4800/7200 |
| 2024-07-17 | Gudimalkapur | 1 | Deshi/FAQ: 1600/4800/7200 |
| 2024-07-18 | Gudimalkapur | 1 | Deshi/FAQ: 1200/4800/6800 |
| 2024-07-19 | Gudimalkapur | 1 | Deshi/FAQ: 1200/4400/5600 |
| 2024-07-22 | Gudimalkapur | 1 | Deshi/FAQ: 400/4000/5600 |
| 2024-10-14 | Gudimalkapur | 1 | Deshi/FAQ: 1200/4000/6000 |
| 2025-12-09 | Gudimalkapur APMC | 1 | Local/Grade A: 80000/160000/320000 |
| 2025-11-25 | Hyderabad (F&V) APMC | 1 | Tomato/Local: 3200/4000/4800 |
| 2021-11-17 | L B Nagar | 1 | Deshi/FAQ: 4000/5000/6000 |
| 2021-11-18 | L B Nagar | 1 | Deshi/FAQ: 4800/5400/6000 |
| 2021-11-19 | L B Nagar | 1 | Deshi/FAQ: 3000/4000/5000 |
| 2021-11-20 | L B Nagar | 1 | Deshi/FAQ: 4000/5000/6000 |
| 2021-11-21 | L B Nagar | 1 | Deshi/FAQ: 3000/4500/6000 |
| 2021-11-23 | L B Nagar | 1 | Deshi/FAQ: 4000/5000/6000 |
| 2021-11-24 | L B Nagar | 1 | Deshi/FAQ: 4800/5800/6800 |
| 2021-11-25 | L B Nagar | 1 | Deshi/FAQ: 3200/4400/5600 |
| 2021-12-06 | L B Nagar | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2021-12-09 | L B Nagar | 1 | Deshi/FAQ: 4000/4400/4800 |
| 2021-12-10 | L B Nagar | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2021-12-11 | L B Nagar | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2023-06-26 | L B Nagar | 1 | Deshi/FAQ: 4000/5600/7200 |
| 2023-06-27 | L B Nagar | 1 | Deshi/FAQ: 4000/5400/6800 |
| 2023-08-10 | L B Nagar | 1 | Deshi/FAQ: 3200/4600/6000 |
| 2023-08-17 | L B Nagar | 1 | Deshi/FAQ: 2800/4200/5600 |
| 2024-06-17 | L B Nagar | 1 | Deshi/FAQ: 2200/4100/6000 |
| 2024-06-18 | L B Nagar | 1 | Deshi/FAQ: 2400/4400/6400 |
| 2024-06-19 | L B Nagar | 1 | Deshi/FAQ: 2800/5000/7200 |
| 2024-06-20 | L B Nagar | 1 | Deshi/FAQ: 2800/5000/7200 |
| 2024-06-21 | L B Nagar | 1 | Deshi/FAQ: 2400/4400/6400 |
| 2024-06-22 | L B Nagar | 1 | Deshi/FAQ: 2400/4200/6000 |
| 2024-06-23 | L B Nagar | 1 | Deshi/FAQ: 2400/4200/6000 |
| 2024-07-16 | L B Nagar | 1 | Deshi/FAQ: 2000/4000/6000 |
| 2024-07-17 | L B Nagar | 1 | Deshi/FAQ: 4000/5600/7200 |
| 2024-07-18 | L B Nagar | 1 | Deshi/FAQ: 2800/4600/6400 |
| 2024-07-19 | L B Nagar | 1 | Deshi/FAQ: 2800/4200/5600 |
| 2024-10-03 | L B Nagar | 1 | Deshi/FAQ: 2400/4200/6000 |
| 2024-10-04 | L B Nagar | 1 | Deshi/FAQ: 2400/4200/6000 |
| 2024-10-05 | L B Nagar | 1 | Deshi/FAQ: 2400/4100/5800 |
| 2024-10-06 | L B Nagar | 1 | Deshi/FAQ: 2400/4000/6000 |
| 2024-10-07 | L B Nagar | 1 | Deshi/FAQ: 2400/4000/6000 |
| 2024-10-08 | L B Nagar | 1 | Deshi/FAQ: 2400/4000/6000 |
| 2024-10-15 | L B Nagar | 1 | Deshi/FAQ: 2800/4000/5600 |
| 2023-06-26 | Mahboob Manison | 1 | Deshi/FAQ: 3200/5600/6800 |
| 2023-06-27 | Mahboob Manison | 1 | Deshi/FAQ: 4000/5600/7200 |
| 2023-06-28 | Mahboob Manison | 1 | Deshi/FAQ: 4000/6000/6400 |
| 2023-06-29 | Mahboob Manison | 1 | Deshi/FAQ: 4000/6000/8000 |
| 2023-06-30 | Mahboob Manison | 1 | Deshi/FAQ: 4000/6000/8000 |
| 2023-07-02 | Mahboob Manison | 1 | Deshi/FAQ: 6000/8000/10000 |
| 2023-07-03 | Mahboob Manison | 1 | Deshi/FAQ: 6400/7600/8800 |
| 2023-07-05 | Mahboob Manison | 1 | Deshi/FAQ: 7200/8000/10000 |
| 2023-07-06 | Mahboob Manison | 1 | Deshi/FAQ: 7200/8800/10400 |
| 2023-07-07 | Mahboob Manison | 1 | Deshi/FAQ: 6400/8000/8800 |
| 2023-07-08 | Mahboob Manison | 1 | Deshi/FAQ: 6400/7200/8000 |
| 2023-07-09 | Mahboob Manison | 1 | Deshi/FAQ: 6000/7200/8800 |
| 2023-07-10 | Mahboob Manison | 1 | Deshi/FAQ: 6000/8000/10000 |
| 2023-07-11 | Mahboob Manison | 1 | Deshi/FAQ: 6000/8000/10000 |
| 2023-07-12 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9400/10800 |
| 2023-07-13 | Mahboob Manison | 1 | Deshi/FAQ: 6400/10000/11200 |
| 2023-07-14 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9200/10400 |
| 2023-07-15 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9200/10400 |
| 2023-07-16 | Mahboob Manison | 1 | Deshi/FAQ: 6000/8000/10000 |
| 2023-07-18 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9600/10800 |
| 2023-07-19 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9600/11200 |
| 2023-07-20 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9000/10000 |
| 2023-07-21 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9000/10000 |
| 2023-07-22 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9000/10000 |
| 2023-07-23 | Mahboob Manison | 1 | Deshi/FAQ: 6000/8000/10000 |
| 2023-07-24 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9600/11200 |
| 2023-07-25 | Mahboob Manison | 1 | Deshi/FAQ: 8000/9600/11200 |
| 2023-07-26 | Mahboob Manison | 1 | Deshi/FAQ: 9600/10400/11200 |
| 2023-07-27 | Mahboob Manison | 1 | Deshi/FAQ: 9600/10400/11200 |
| 2023-07-28 | Mahboob Manison | 1 | Deshi/FAQ: 9600/10400/11200 |
| 2023-08-10 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4600/6000 |
| 2024-06-10 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4400/4800 |
| 2024-06-11 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4600/5200 |
| 2024-06-12 | Mahboob Manison | 1 | Deshi/FAQ: 3600/4000/4400 |
| 2024-06-15 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4800/5600 |
| 2024-06-17 | Mahboob Manison | 1 | Deshi/FAQ: 4000/5000/6000 |
| 2024-06-18 | Mahboob Manison | 1 | Tomato/FAQ: 4000/5000/6000 |
| 2024-06-19 | Mahboob Manison | 1 | Deshi/FAQ: 4800/5400/6000 |
| 2024-06-20 | Mahboob Manison | 1 | Deshi/FAQ: 4800/5800/6800 |
| 2024-06-21 | Mahboob Manison | 1 | Deshi/FAQ: 4800/5800/6800 |
| 2024-06-22 | Mahboob Manison | 1 | Deshi/FAQ: 4800/5400/6000 |
| 2024-06-23 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4200/5200 |
| 2024-06-24 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/5200 |
| 2024-06-25 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4400/5600 |
| 2024-07-10 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-07-11 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-07-12 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4800/5600 |
| 2024-07-13 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4400/4800 |
| 2024-07-14 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4800/5600 |
| 2024-07-15 | Mahboob Manison | 1 | Deshi/FAQ: 3250/4000/4800 |
| 2024-07-16 | Mahboob Manison | 1 | Deshi/FAQ: 4000/5000/6000 |
| 2024-07-17 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4800/5600 |
| 2024-07-18 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4800/5600 |
| 2024-07-19 | Mahboob Manison | 1 | Deshi/FAQ: 4000/5000/6000 |
| 2024-07-20 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-07-21 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-07-22 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-07-23 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-07-25 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-07-26 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-09-25 | Mahboob Manison | 1 | Deshi/FAQ: 2800/4000/4400 |
| 2024-09-28 | Mahboob Manison | 1 | Deshi/FAQ: 2800/4000/4800 |
| 2024-09-29 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4000/4800 |
| 2024-10-03 | Mahboob Manison | 1 | Deshi/FAQ: 4000/5600/7200 |
| 2024-10-04 | Mahboob Manison | 1 | Deshi/FAQ: 4000/5600/7200 |
| 2024-10-05 | Mahboob Manison | 1 | Deshi/FAQ: 4000/5600/7200 |
| 2024-10-06 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4600/6000 |
| 2024-10-07 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4600/6000 |
| 2024-10-08 | Mahboob Manison | 1 | Deshi/FAQ: 2400/4800/7200 |
| 2024-10-09 | Mahboob Manison | 1 | Deshi/FAQ: 4000/4800/6000 |
| 2024-10-11 | Mahboob Manison | 1 | Deshi/FAQ: 2800/4000/4800 |
| 2024-10-13 | Mahboob Manison | 1 | Deshi/FAQ: 3200/4600/6000 |
| 2024-10-15 | Mahboob Manison | 1 | Deshi/FAQ: 2400/4000/5600 |
| 2025-08-06 | Mahboob Manison | 1 | Deshi/FAQ: 2400/4000/4400 |
| 2026-09-21 | RYTHU BAZAR ERRAGADDA | 1 | Deshi/Grade A: 3900/3900/3900 |

#### Lowest modal-price observations

| Date | Market | Variety | Grade | Min_Price | Modal_Price | Max_Price |
|---|---|---|---|---|---|---|
| 2025-12-09 | Gudimalkapur APMC | Local | Grade A | 8 | 16.00 | 32 |
| 2025-03-27 | L B Nagar | Deshi | Non-FAQ | 200 | 250.00 | 300 |
| 2025-03-28 | L B Nagar | Deshi | Non-FAQ | 200 | 250.00 | 300 |
| 2021-01-22 | Bowenpally | Deshi | FAQ | 200 | 300.00 | 400 |
| 2021-05-06 | Bowenpally | Deshi | FAQ | 200 | 300.00 | 400 |
| 2021-05-07 | Bowenpally | Deshi | FAQ | 200 | 300.00 | 400 |
| 2021-01-16 | Bowenpally | Deshi | FAQ | 200 | 300.00 | 400 |
| 2021-01-17 | Bowenpally | Deshi | FAQ | 200 | 300.00 | 400 |
| 2021-01-30 | Bowenpally | Deshi | FAQ | 200 | 300.00 | 400 |
| 2021-01-24 | Gudimalkapur | Deshi | FAQ | 200 | 300.00 | 400 |

#### Highest modal-price observations

| Date | Market | Variety | Grade | Min_Price | Modal_Price | Max_Price |
|---|---|---|---|---|---|---|
| 2025-12-09 | Gudimalkapur APMC | Local | Grade A | 80000 | 160,000.00 | 320000 |
| 2023-07-28 | Mahboob Manison | Deshi | FAQ | 9600 | 10,400.00 | 11200 |
| 2023-07-27 | Mahboob Manison | Deshi | FAQ | 9600 | 10,400.00 | 11200 |
| 2023-07-26 | Mahboob Manison | Deshi | FAQ | 9600 | 10,400.00 | 11200 |
| 2023-07-13 | Mahboob Manison | Deshi | FAQ | 6400 | 10,000.00 | 11200 |
| 2023-07-25 | Mahboob Manison | Deshi | FAQ | 8000 | 9,600.00 | 11200 |
| 2023-07-19 | Mahboob Manison | Deshi | FAQ | 8000 | 9,600.00 | 11200 |
| 2023-07-18 | Mahboob Manison | Deshi | FAQ | 8000 | 9,600.00 | 10800 |
| 2023-07-24 | Mahboob Manison | Deshi | FAQ | 8000 | 9,600.00 | 11200 |
| 2023-07-12 | Mahboob Manison | Deshi | FAQ | 8000 | 9,400.00 | 10800 |

## 5. Data-quality findings

### Missing cells

| Column | Missing cells | Missing percent |
|---|---|---|
| Arrival_Date | 0 | 0.00 |
| Commodity | 0 | 0.00 |
| Commodity_Code | 0 | 0.00 |
| District | 0 | 0.00 |
| Grade | 0 | 0.00 |
| Market | 0 | 0.00 |
| Max_Price | 0 | 0.00 |
| Min_Price | 0 | 0.00 |
| Modal_Price | 0 | 0.00 |
| State | 0 | 0.00 |
| Variety | 0 | 0.00 |

- Missing values: none in the 11 source columns.
- Invalid/unparseable arrival dates under day-first parsing: 0.
- Numeric parse failures: Min_Price 0, Max_Price 0, Modal_Price 0.
- Zero values: Min_Price 0, Max_Price 0, Modal_Price 0.
- Negative values: Min_Price 0, Max_Price 0, Modal_Price 0.
- Rows violating Min_Price ≤ Modal_Price ≤ Max_Price: 0.
- Exact duplicate full rows: 0; rows participating in such duplicates: 0.
- Candidate duplicate key: State + District + Market + Commodity + date + variety + grade. Repeated key groups: 4; total rows in those groups: 8; extra rows beyond one per group: 4. All groups have differing price triples.

### Conflicting repeated keys

| Date | Market | Variety | Grade | Rows | Min / modal / max values |
|---|---|---|---|---|---|
| 2025-12-09 | Gudimalkapur APMC | Local | Grade A | 2 | 8/16/32; 80000/160000/320000 |
| 2025-02-17 | Mahboob Manison | Deshi | FAQ | 2 | 600/800/1000; 480/540/600 |
| 2026-09-01 | RYTHU BAZAR ERRAGADDA | Deshi | Grade A | 2 | 2100/2100/2100; 1900/1990.6/2100 |
| 2026-09-24 | RYTHU BAZAR ERRAGADDA | Deshi | Grade A | 2 | 1800/1800/1800; 1800/1850/1900 |

These rows are unresolved conflicts. Keep all of them in the source and flag them. A market/date key alone is not unique because different varieties can occur on the same date.

Other forecasting limitations include intermittent observations within markets, unverified price unit, no market-ID crosswalk, no definitions for grade/variety labels, and no codebook for Commodity_Code. Missing dates must not be interpreted as zero-price days.

## 6. Visualizations

All price axes identify the unit as unverified. Monthly trends use observed values only; gaps are not interpolated. The market boxplot uses a logarithmic axis and omits outlier dots for display readability.

- Monthly median modal-price value: [`docs/eda_charts/monthly_modal_price_trend.png`](eda_charts/monthly_modal_price_trend.png)
- Monthly median modal-price value for five highest-volume market labels: [`docs/eda_charts/monthly_modal_price_by_top_markets.png`](eda_charts/monthly_modal_price_by_top_markets.png)
- Year-wise record distribution: [`docs/eda_charts/yearly_record_counts.png`](eda_charts/yearly_record_counts.png)
- Market-wise record distribution: [`docs/eda_charts/market_record_counts.png`](eda_charts/market_record_counts.png)
- Modal-price distribution by market label: [`docs/eda_charts/modal_price_distribution_by_market.png`](eda_charts/modal_price_distribution_by_market.png)
- Missing values by column: [`docs/eda_charts/missing_values_by_column.png`](eda_charts/missing_values_by_column.png)

## 7. Limitations and recommendations

- Keep Bowenpally and Bowenpally APMC separate unless official market identifiers or written confirmation prove equivalence.
- Obtain written confirmation of the official price unit for this exact data.gov.in resource before assigning currency/unit or comparing with external prices.
- Ask the source owner how the four repeated keys with differing prices should be interpreted.
- Define the forecasting grain and policy for variety/grade observations; do not silently aggregate them.
- Preserve missing dates and suspicious-value flags through any future pipeline. Do not silently impute or remove records.
- Keep this historical CSV separate from the national snapshot.

**Readiness:** Suitable for descriptive EDA, but **not ready for forecasting preprocessing** until the price unit, conflicting records, and market identifier handling are clarified. Obtain those confirmations, then approve explicit transformation rules. No preprocessing was performed.
