# Verification report (2026-12-09)

- Client production build: passed without the prior >500 kB warning after lazy loading storage monitoring (main chunk 304.21 kB; storage chunk 437.21 kB).
- Client unit tests: passed, 2/2.
- Server unit tests: passed, 12/12.
- Isolated MongoDB/auth/CRUD integration tests: passed, 9/9 subtests using local `harvestiq_test`; test-created records are individually cleaned and cleanup is verified.
- ML HTTP unittest suite: passed, 6 tests including invalid inputs and deterministic fallback (`python -m unittest discover -s tests -v` in `ml-service`).
- Authentication integration: registration, password hash persistence, HTTP-only cookie issuance, login, `/auth/me`, and protected-route rejection tested in the isolated database.
- FastAPI HTTP checks: health, shelf life, risk, loss and explain returned successful responses. Unsupported crop, humidity >100%, and current quantity above harvested quantity returned HTTP 422.
- Normal MongoDB connection: connected read-only to local `harvestiq`; observed counts Crop 1, Batch 1, StorageObservation 1, Prediction 0, PriceRecord 1, LossAssessment 1, StorageThreshold 0. No normal-database writes were performed during that check.
- React → Express → FastAPI proxy endpoints tested over local HTTP for health, all estimators and explanation. UI browser automation and production deployment were not exercised.
- `npm audit --omit=dev`: 0 vulnerabilities. Full `npm audit` reports two moderate findings in the development-only nodemon/minimatch chain; npm proposes a forced nodemon downgrade, which was not applied.

## Verification addendum (2026-12-11)

- Express unit tests: 28/28 passed, including authenticated weather route validation, external failure/timeout handling, cache expiry, AI weather-context formatting, blank numeric handling, and market-price range validation.
- React unit tests: 20/20 passed, including weather display mapping, location input validation, and loading/error/empty/populated view states.
- FastAPI tests: 21/21 passed after adding deterministic weather-context coverage. The assistant identifies Open-Meteo values as model forecast data, not field measurements; Ollama remains the default.
- React production build passed. `npm run lint` exited successfully with one existing warning at `client/src/App.jsx` for a `Date` call during render; no weather component lint warning remains.
- Live authenticated Express → Open-Meteo geocoding and seven-day forecast requests for Hyderabad, Telangana returned HTTP 200 with `Asia/Kolkata` timezone and daily ET₀ data. No credentials were used.
- Authenticated Express → FastAPI market forecasting was verified over HTTP for both 7-day and 14-day horizons using the actual historical CSV.
- `scripts/evaluate_tomato_market_forecast.py` reran against the original CSV and selected persistence on validation (MAE 150.00 versus Random Forest 165.88, Extra Trees 187.06, HistGradientBoosting 171.79, and Ridge 200.77). Final chronological persistence test remained MAE 119.23, RMSE 187.34, sMAPE 7.72 on 52 dates, raw unverified scale. The script wrote no artifacts.
- The separate Mongo CRUD integration test could not run because `HARVESTIQ_TEST_MONGODB_URI` is not configured in this environment. It was not redirected to normal `harvestiq`; no database writes were made for this audit.
- Full server and client npm audits: zero known vulnerabilities after pinning the transitive development-only `minimatch` to patched `11.0.12`; Nodemon remains at `3.1.14`.

## Final preparation rerun (2026-12-11)

The following checks were run again during final project preparation:

- React unit suite: **20/20 passed**; production build passed. Code splitting produced a largest displayed JS chunk of 418.17 kB; Vite emitted no bundle-size warning. Lint exited successfully with one existing `react(purity)` warning at `client/src/App.jsx:81` for calling `Date` during render.
- Express unit suite: **28/28 passed**.
- Express → FastAPI market-forecast integration: **1/1 passed**. The test started the existing local FastAPI service, verified authenticated history and 7/14-day horizons, and confirmed anonymous access is rejected.
- Isolated MongoDB CRUD suite: **11/11 passed** using a process-scoped URI to local `harvestiq_test`. The test harness did not use `MONGODB_URI`; the normal `harvestiq` database was not used or modified.
- FastAPI suite: **21/21 passed** using the project's `ml-service/.venv` interpreter. `pip check` reported no broken requirements.
- `npm audit --audit-level=moderate`: zero vulnerabilities for both client and server.
- Tomato forecast evaluator: passed with the checked-in source dataset; it selected last-observation persistence by validation MAE and wrote no artifacts. Metrics remain in the undocumented, unverified source scale.
- Ollama was not live-tested in this pass because the `ollama` executable was unavailable on this session's PATH. The FastAPI provider tests passed; the project owner had previously reported successful local Qwen chat behavior.

These are local tests/build checks, not a production deployment or public-security certification. Git tracking status could not be reported because the workspace has no `.git` metadata.
