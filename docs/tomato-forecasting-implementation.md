# Tomato Market Price Forecasting

## Current implementation

HarvestIQ serves an authenticated, read-only tomato market endpoint through the existing FastAPI and Express services. The React Market Price Predictions page displays actual history, forecast dates, the baseline name/version, and chronological holdout metrics. No MongoDB records or source CSV files are used or changed by this endpoint.

The supported series is the exact source market label **Bowenpally APMC** in Telangana/Hyderabad. It is intentionally not merged with the historical label **Bowenpally** because the project has no verified market-ID crosswalk. The raw historical file contains 524 variety-level rows for this label across 375 reporting dates from 2025-11-01 through 2026-12-07. On dates with multiple variety quotes, the series uses their median modal price. This is not quantity weighted. The 27 unreported calendar days in that interval remain absent; no price is interpolated.

The separate `data/raw/agmarknet_market_prices.csv` is a one-day national snapshot dated 2026-12-08. It has no Bowenpally observation and is not used for training or the forecast.

`data/processed/telangana_tomato_records.csv` contains only 10 market rows from that same 2026-12-08 snapshot. It is not a processed version of the 2021–2026 history and is not used for the forecast.

## Model selection and evaluation

The reproducible evaluator is `scripts/evaluate_tomato_market_forecast.py`. Run it from the project root:

```powershell
.\ml-service\.venv\Scripts\python.exe scripts/evaluate_tomato_market_forecast.py
```

It reads the raw source file without writing any artifact. It uses the first 70% of the time-ordered usable observations for development, the next 15% for validation/model selection, and the final 15% as a held-out test. The first 30 observations are reserved for lag-feature warm-up. Regressors compared on validation were RandomForest, ExtraTrees, HistGradientBoosting, Ridge, and a last-observation persistence baseline. The baseline had the lowest validation MAE, so no fitted sklearn model is promoted or represented as trained.

Observed run on this project dataset:

| Validation candidate | MAE (raw source scale) | RMSE (raw source scale) | sMAPE |
|---|---:|---:|---:|
| Last-observation persistence | 150.00 | 218.39 | 11.18% |
| RandomForestRegressor | 165.88 | 226.59 | 12.10% |
| ExtraTreesRegressor | 187.06 | 247.40 | 13.22% |
| HistGradientBoostingRegressor | 171.79 | 229.16 | 12.38% |
| Ridge | 200.77 | 258.21 | 14.25% |

The selected persistence baseline was then evaluated on the untouched final 52 observations, 2026-10-16 through 2026-12-07: **MAE 119.23, RMSE 187.34, sMAPE 7.72%**. These are historical one-step-ahead results in the raw numeric scale, not a guarantee of future accuracy. The current forecast repeats the latest observed daily median for each requested forecast date. It is a transparent reference baseline, not a calibrated selling recommendation.

## Data-quality limits

- The CSV and the exact OGD resource schema do not state the price unit. The app labels the unit **UNVERIFIED** and does not render a rupee/quintal unit or convert values. AGMARKNET documentation states that price units can be defined per commodity variety, so a generic assumption is unsafe. See the [official resource page](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity) and [AGMARKNET data-entry manual](https://agmarknet.gov.in/DailyDataEntry/UserManual.pdf).
- The historical dataset has four conflicting repeated date/market/commodity/variety/grade keys across other markets. None is in the selected Bowenpally APMC series. The endpoint nevertheless rejects a repeated date/variety/grade key in its selected series rather than silently dropping a row.
- The market label identity transition is not confirmed. The forecast does not join `Bowenpally` to `Bowenpally APMC`.
- Daily variety composition changes, and the date median is not weighted by arrivals or sales volume.
- Only about 13 months are available for this exact recent market label, which does not establish recurring multi-year seasonality.
- A source-price unit confirmation, verified market-ID mapping, source clarification for disputed rows, and additional years of validated history are still needed before presenting a trained or commercially reliable forecast.

## API

- FastAPI: `GET /forecast/tomato?market=Bowenpally%20APMC&horizon=7` (`horizon` is 1–14 days).
- Express, authenticated: `GET /api/ml/tomato-market-forecast?market=Bowenpally%20APMC&horizon=7`.
- The API returns historical date/price points, forecast date/price points, model version, test metrics, coverage, unit status, and limitations. An unsupported market or horizon is rejected; unavailable or invalid source data returns a diagnostic error.

## Reproduction and checks

The service reads `data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv` by default. An optional `HARVESTIQ_TOMATO_DATASET` process environment variable can point to another CSV; it must have the same validated source schema. The source is opened read-only. HTTP tests use the actual project CSV.
