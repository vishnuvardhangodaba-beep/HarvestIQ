# HarvestIQ Data Quality Issue Register

**Source:** `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv`<br>
**Source SHA-256:** `5e1c844291cbde071bddfaec07706380ace43be637fbd9605509eea564298ba2`<br>
**Related analyses:** `docs/tomato-market-eda-report.md`; `docs/historical-dataset-validation-report.md`<br>
**Scope:** Findings are recorded as observed. No source values were altered, removed, corrected, imputed, or merged.

## Issue register

| Issue ID | Description | Evidence from dataset | Potential forecasting impact | Clarification or decision required | Current status |
|---|---|---|---|---|---|
| DQ-01 | Price unit is unverified. | The three fields are `Min_Price`, `Max_Price`, and `Modal_Price`; neither CSV nor exact resource metadata specifies a unit. | Values cannot be interpreted, compared to external prices, or given a currency/unit label. Scaling and target interpretation remain uncertain. | Obtain written DMI confirmation of unit and currency context for this exact resource/export. | **Open — official DMI clarification required.** |
| DQ-02 | Conflicting repeated key: Mahboob Manison, Deshi, FAQ, 2025-02-17. | Two rows share State, District, Market, Commodity, date, Variety, and Grade. Values: `09/12/2025` / `Gudimalkapur APMC` / `Local` / `Grade A`: min=8, modal=16.0, max=32; min=80000, modal=160000.0, max=320000.
`17/02/2025` / `Mahboob Manison` / `Deshi` / `FAQ`: min=600, modal=800.0, max=1000; min=480, modal=540.0, max=600.
`01/09/2026` / `RYTHU BAZAR ERRAGADDA` / `Deshi` / `Grade A`: min=2100, modal=2100.0, max=2100; min=1900, modal=1990.6, max=2100.
`24/09/2026` / `RYTHU BAZAR ERRAGADDA` / `Deshi` / `Grade A`: min=1800, modal=1800.0, max=1800; min=1800, modal=1850.0, max=1900.
 | Two different targets exist for the same candidate observation key; model target selection and evaluation could be ambiguous. | Ask DMI how repeated same-key records should be interpreted and whether source revisions/record identifiers exist. | **Open — source clarification required. Preserve both rows.** |
| DQ-03 | Conflicting repeated key: Gudimalkapur APMC, Local, Grade A, 2025-12-09. | Two rows share the same candidate key: min/modal/max **8/16/32** and **80,000/160,000/320,000**. | Extreme scale disagreement may dominate loss/metrics and distort model fit; unit or transcription issue is possible but unconfirmed. | Ask DMI to verify both values and explain whether either is erroneous, revised, or reported on a different basis. Do not choose one without evidence. | **Open — urgent source clarification required. Preserve both rows.** |
| DQ-04 | Conflicting repeated key: RYTHU BAZAR ERRAGADDA, Deshi, Grade A, 2026-09-01. | Two same-key rows: min/modal/max **2,100/2,100/2,100** and **1,900/1,990.6/2,100**. | Duplicate target ambiguity can affect training rows and validation splits. | Request source interpretation; later processing must define a documented disposition without deleting master data. | **Open — source clarification required. Preserve both rows.** |
| DQ-05 | Conflicting repeated key: RYTHU BAZAR ERRAGADDA, Deshi, Grade A, 2026-09-24. | Two same-key rows: **1,800/1,800/1,800** and **1,800/1,850/1,900**. | Same-key targets differ, creating label ambiguity. | Request source interpretation and retain both records until resolved. | **Open — source clarification required. Preserve both rows.** |
| DQ-06 | High modal-price values flagged by Tukey screening. | The EDA applied a 1.5×IQR screen to `Modal_Price`; Q1=800, Q3=2,000, upper fence=3,800. It flagged **255** observations above the fence. The EDA lists these by market/date and values. | Genuine spikes may be informative, while errors or scale inconsistencies can dominate model fitting. Blind exclusion or inclusion can bias results. | Review flags against authoritative source records and known market context. Approve a reproducible treatment policy; retain all raw values and flag status. | **Review required — flags are not confirmed errors. No deletion authorized.** |
| DQ-07 | Bowenpally and Bowenpally APMC are distinct labels with unresolved identity. | CSV contains **1,425** `Bowenpally` records and **524** `Bowenpally APMC` records. Their dates overlap on 2025-11-01 to 2025-11-05; the EDA found matching variety/grade/price tuples on those five dates. This does not prove one physical market. | Combining could double-count or join distinct markets; keeping separate may split a single market history if they are aliases. | Request official market IDs or written DMI/Telangana authority confirmation. Keep labels separate until then. | **Open — official market identity clarification required.** |
| DQ-08 | Calendar dates with no record in any market. | Across 2021-01-01 to 2026-12-07, there are 2,042 observed dates out of 2,167 calendar dates; **125 dates** have no record in any market. Market-specific gaps are longer, including Bowenpally's 66 unobserved days between 2025-06-03 and 2025-08-09. | Missing observations can create irregular time steps, seasonal coverage gaps, and biased evaluation if treated as zero or filled without justification. | No DMI decision is required to preserve gaps. Later processing must specify calendar frequency, keep missing dates as missing, and avoid treating them as zero-price observations. | **Known — handle through documented processing rules; no imputation performed.** |
| DQ-09 | Other Tukey flags and low-end anomaly require review, not automatic correction. | The 255 high flags are spread across multiple markets and years. A low-end exploratory marker (`Modal_Price < 200`) finds one record: Gudimalkapur APMC, 2025-12-09, modal 16, paired with modal 160,000 on the same key. No values fell below their field-specific lower Tukey fences. | Unreviewed extremes can affect model scale and error metrics. Magnitude-only rules cannot distinguish real volatility from bad data, especially while units are unknown. | Keep as quality flags. Use source confirmation and an approved, auditable inclusion policy; do not silently cap or remove values. | **Open — review and DMI clarification for the paired conflict.** |
| DQ-10 | Market/date/variety/grade grain and market naming are not fully documented. | EDA found 15 exact market labels and multiple market/date rows for differing varieties. Other possible label pairs include Gudimalkapur / Gudimalkapur APMC and Mahboob Manison / Mahboob Manison APMC with matching tuples on overlapping dates. No official crosswalk is present. | Incorrect aggregation can mix varieties, grades, or markets; unrecognized alias changes can split a time series. | Define the forecast grain. Preserve original labels; create a versioned mapping only from official market IDs or documented authority evidence. | **Open — market mapping requires official identifiers; grain can be documented during processing.** |
| DQ-11 | Coverage and source fields have limits for forecasting. | File ends 2026-12-07; applied download filter ended 2026-12-08. `Commodity_Code` is 78 throughout but no codebook is included; grade and variety definitions are absent. No missing cells were found, all dates parse, all price fields are numeric, no exact full-row duplicates or min≤modal≤max violations were found. | Partial latest-period coverage and undefined category semantics limit reproducibility and feature interpretation. | Record the actual coverage; request code/grade/variety definitions if needed. Do not infer an unobserved 2026-12-08 record. | **Known — document limitation; source clarification if category definitions are needed.** |

## Clarification versus processing decisions

### Requires official DMI or market-authority clarification

- Price unit and currency basis (DQ-01).
- Interpretation and validity of all four conflicting same-key groups (DQ-02 through DQ-05).
- Whether Bowenpally and Bowenpally APMC share an official market identity, including stable market codes (DQ-07). Similar possible aliases should also be checked before normalization (DQ-10).
- Category/code definitions or the latest available date, if required for a reproducible forecasting scope (DQ-11).

### Can be handled through documented processing rules after approval

- Keep all raw rows and add duplicate-group identifiers and review flags; never silently deduplicate (DQ-02 through DQ-05).
- Preserve Tukey and low-end review flags without treating them as errors or deleting/capping values (DQ-06, DQ-09).
- Keep unobserved dates missing; define the time index and evaluation windows without zero-filling or inventing observations (DQ-08).
- Preserve raw market labels and apply only an evidence-backed, versioned mapping; explicitly define the forecasting grain across variety and grade (DQ-07, DQ-10).
- Record the file's actual end date and code/category limitations in the dataset manifest (DQ-11).

## Readiness

The dataset remains useful for descriptive analysis, but it is **not ready for forecasting preprocessing** until the unit, conflicting values, and market identity questions are clarified and explicit processing rules are approved. No records were modified as part of this register.
