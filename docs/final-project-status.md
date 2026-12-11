# HarvestIQ project status

**Reviewed:** 2026-12-11. Historical audits are retained and labeled; this page records the current implementation and latest verification known for this review.

## Working project modules

- **Frontend:** React 19/Vite dashboard with authentication, responsive navigation, crop and harvest-batch CRUD, Storage Monitoring, Spoilage & Loss Assessment, weighted loss analytics, tomato market prices/forecast, weather monitoring, and AI Agricultural Assistant. The user has manually verified Weather Monitoring and the Ollama assistant in the dashboard.
- **Express/MongoDB:** Authenticated workspace CRUD, storage analytics and configured thresholds, loss analytics, weather proxy, ML proxies, and AI chat proxy. Runtime guards separate normal (`harvestiq`), demo (`harvestiq_demo`), and isolated test (`harvestiq_test`) database names. Accounts currently share application records; records are not tenant-isolated.
- **FastAPI:** Health checks, transparent shelf-life/spoilage/loss baselines, explanation/chat provider, and tomato reference forecast. Ollama with Qwen 2.5 3B is the default. Provider failures return errors instead of fabricated AI responses.
- **Weather:** Authenticated Express endpoints use Open-Meteo geocoding and forecast APIs with coordinate validation, timeouts, and 10-minute in-memory caching. Weather context is labeled as an external forecast, not a farm sensor reading. Weather is not persisted in MongoDB.

## Market price data and forecast

`data/raw/telangana_hyderabad_tomato_historical_2021_2026.csv` supplies the exact source label **Bowenpally APMC**. The evaluated series contains 524 variety-level records aggregated to 375 reporting-date medians from 2025-11-01 through 2026-12-07. Missing dates are not interpolated. `agmarknet_market_prices.csv` is a 12,445-row single-day national snapshot dated 2026-12-08; the processed Telangana file has 10 rows from that snapshot. Neither is merged into the forecast series.

The deployed reference (`tomato-persistence-v1`) repeats the last observed daily median. Chronological validation compared it with Random Forest, Extra Trees, HistGradientBoosting, and Ridge. Persistence validation MAE/RMSE/sMAPE were 150.00/218.39/11.18, while candidate MAEs were 165.88, 187.06, 171.79, and 200.77 respectively. Final 52-observation chronological test metrics were MAE 119.23, RMSE 187.34, and sMAPE 7.72. **All values are in the raw, unverified source scale.** The source does not document a price unit; market-label mapping, conflicting source keys, and flagged prices need source-owner review. Do not convert to INR/quintal or use this baseline as a validated selling recommendation.

## ML, AI, and deployment limits

- There are no suitable verified labels for shelf-life, spoilage classification, or loss training. Those features remain transparent rules/calculations, not validated ML predictions.
- City weather cannot establish field rainfall, soil moisture, crop stage, or irrigation requirements. No connected farm sensor or verified crop-water dataset is present.
- The AI assistant uses supplied application context and session history. Ollama/Qwen is local and does not require an API key; OpenAI is optional and server-side only.
- Authentication is present, but records are shared across accounts. Email verification, password recovery, MFA, roles, and per-user data ownership are absent.
- There is no production TLS/reverse-proxy setup or production infrastructure configuration. Do not expose the current application publicly.

## Latest local verification (2026-12-11)

- React unit tests: **20/20 passed**.
- Express unit tests: **28/28 passed**.
- Express-to-FastAPI market forecast HTTP integration: **1/1 passed**, including authenticated 7- and 14-day responses and anonymous rejection.
- Isolated MongoDB CRUD integration: **11/11 passed** on local `harvestiq_test`; the normal `harvestiq` database was not used. Test cleanup is scoped to IDs created by the run.
- FastAPI tests: **21/21 passed** using `ml-service/.venv`.
- React production build: **passed**, with code splitting and no bundle-size warning.
- React lint: **passed with one existing purity warning** for `Date` use during render in `client/src/App.jsx`.
- `npm audit --audit-level=moderate`: **zero vulnerabilities** in both client and server. Python `pip check`: **no broken requirements**.
- Tomato forecast evaluation: **passed**; persistence remained best on validation and no artifacts were written.
- Live weather API checks and manual browser verification of weather and the Ollama assistant were completed in earlier project verification; they were not repeated in this preparation pass. The `ollama` command was not available on this session's PATH, so the installed model was not rechecked here.
- Git tracking/history could not be inspected because this workspace has no `.git` metadata.

See [README](../README.md) for local startup and test commands, [testing report](testing-report.md) for detailed results, and [deployment guide](deployment-guide.md) for blockers.
