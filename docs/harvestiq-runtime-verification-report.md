# HarvestIQ Runtime Verification Report

> Historical snapshot from 2026-12-08. Its “not implemented” and “blocked” findings describe that earlier code state and are superseded by [`final-project-status.md`](final-project-status.md) and [`testing-report.md`](testing-report.md). Later implementation and verification addenda are preserved below.

**Date:** 2026-12-08<br>
**Scope:** Runtime checks of existing services and read-only API checks. No packages, code, environment settings, historical data, or existing database records were changed. CRUD mutation and persistence round-trip tests were not run because they require writes; no test records were created.

| Test name | Expected result | Actual result | Status | Error details | Recommended fix / next step |
|---|---|---|---|---|---|
| Project instructions and scripts | Identify local instructions and existing test/start scripts before running services. | No `AGENTS.md` was found in the project. Vite `npm run dev`, Express `npm run dev`, and Uvicorn startup commands are present/available. Server `npm test` is a placeholder that exits with error. | Pass | None. | Add real tests in a later approved task. |
| Frontend HTTP startup | Vite responds at `http://localhost:5173/`. | HTTP 200; Vite HTML and React entry module returned. A Vite process was already listening. | Pass | None. | Browser rendering and interactions were not exercised. |
| Dashboard rendering/navigation | Dashboard mounts; all six sections can be navigated; no browser console errors. | Not checked in a browser. Static source shows landing/dashboard state and six button-driven sections in `client/src/App.jsx`; no React Router. | Blocked | No browser automation/console session was used in this runtime pass. | Run a browser-based smoke test for Overview, Batches, Crops, Storage, Loss, and Price Records; record console/network errors. |
| Frontend API integration | Axios requests use the Vite proxy and receive API data. | `client/src/services/api.js` uses `/api`; `client/vite.config.js` proxies to port 5000. Backend health responds and all five operational collection GET endpoints responded successfully. UI-originated requests and failed-request display were not observed in browser devtools. | Partially implemented | Browser network panel not inspected. | Verify requests in browser and check behavior when one API endpoint fails. |
| Express startup and health | Express responds on port 5000 and reports database status. | `GET http://localhost:5000/api/health` returned HTTP 200 with `status: ok` and `database: connected`. Process was already listening; a fresh startup was not observed. | Pass | None. | Add an automated health test. |
| MongoDB connection | Backend health confirms connected state and MongoDB can be queried. | Health reports connected. A direct read-only Mongoose connection to local `harvestiq` succeeded and listed six collections: `crops`, `batches`, `storageobservations`, `lossassessments`, `pricerecords`, `predictions`. | Pass | None. | Verify persistence with isolated test records in a separately approved mutation pass. |
| Crop API read | `GET /api/crops` returns JSON records. | Request succeeded; response was an array (PowerShell displayed its unwrapped `.Count` as 1, so this run does not report a reliable record count). | Pass | No HTTP error. | Use an explicit JSON parser for future record-count reporting. |
| Batch API read | `GET /api/batches` returns JSON records. | Request succeeded; response was an array. | Pass | No HTTP error. | Add integration coverage. |
| Storage API read | `GET /api/storage-observations` returns JSON records. | Request succeeded; response was an array. | Pass | No HTTP error. | Verify records and provenance through UI in a browser test. |
| Loss API read | `GET /api/loss-assessments` returns JSON records. | Request succeeded; response was an array. | Pass | No HTTP error. | Add endpoint tests for calculated quantity and percentage. |
| Market-price API read | `GET /api/price-records` returns JSON records. | Request succeeded; response was an array. | Pass | No HTTP error. | Test query/pagination behavior when implemented. |
| CRUD create/update/delete and Mongo persistence | Test records can be created, fetched, updated, and deleted without changing existing records. | Not run. These calls write to MongoDB; this pass created no records and performed no mutations. | Blocked | No write/persistence round trip executed. | In an approved test pass, create uniquely tagged records, verify reads/updates, and delete only IDs created by that test after confirming identity. |
| Request validation | Invalid inputs return a client error without persisting data. | Empty crop name POST returned HTTP 400. Invalid batch crop ID POST returned HTTP 400. Neither request created a record. | Pass | Response body details were not retained in this report. | Add assertions for error JSON schema and field-specific messages. |
| Loss calculation | Loss amount and percent are calculated and persisted correctly. | Not exercised; requires a successful write and follow-up read. Source code calculates these in `server/src/routes/resourceRoutes.js`. | Blocked | No test record created. | Include observed and estimated test cases in the approved CRUD test pass. |
| FastAPI startup | Uvicorn starts on port 8000. | Started successfully with the existing virtual environment; application startup completed. | Pass | None. | None for health-only scope. |
| FastAPI endpoint inventory | Existing endpoints are recorded; no prediction endpoint is assumed. | Source defines only `GET /health`. Live `GET http://127.0.0.1:8000/health` returned HTTP 200 with status `ok`. No prediction route exists. | Pass | None. | Add prediction endpoints only after separate design and data approval. |
| Express-to-FastAPI integration | Express forwards prediction requests to FastAPI. | No HTTP client, service call, or prediction route was found in Express; no integration test applies. | Not implemented | Express does not communicate with FastAPI in the inspected source. | Implement a versioned service contract and test timeout/error propagation in a later phase. |
| Sensor/import integration | Storage readings arrive from a real configured source. | No device, sensor, or importer was running or found in application source. UI supports manually entered values and a stored source label. | Not implemented | A `sensor` source value does not prove sensor-originated data. | Design a verified ingestion route and provenance controls. |
| Git status | Report tracked/untracked changes. | `git status --short` failed: the workspace is not a Git repository; no `.git` directory was found. | Blocked | `fatal: not a git repository`. | Locate or restore the intended Git checkout before relying on Git status. |

## Integration summary

- **React/Vite → Express:** Vite proxy and Axios configuration exist. HTTP endpoints respond; browser-originated API calls and console errors were not inspected.
- **Express → MongoDB:** Working at the time of check. Health returned connected, and a direct read-only collection listing found six expected collections.
- **Express → FastAPI:** Missing. No call path or prediction route exists.
- **Sensor → storage module:** Missing. Readings are user-entered; source labels are not connected to devices.

## Overall result and next steps

Core services are reachable and the Express health check confirms a MongoDB connection. Read-only collection endpoints and two invalid-input validation cases responded as expected. Runtime CRUD persistence, loss calculation, browser rendering/navigation, and browser console/network inspection remain unverified. The FastAPI service is health-only, with no ML endpoints; no Express-to-FastAPI integration exists.

Recommended order: (1) browser smoke test and capture console/network errors; (2) obtain approval for a uniquely tagged test-record round trip and cleanup limited to those newly created IDs; (3) add automated API tests; (4) design Express/FastAPI integration after forecasting data decisions are resolved.

No application code, environment variables, historical CSV, forecasting documentation, or pre-existing database records were modified. FastAPI was started for testing during this pass.

## Phase 3 Step 2 Addendum: Frontend Navigation and CRUD Persistence

**Verification date:** 2026-12-08. This addendum records the follow-up browser checks and supersedes earlier statements that browser checks had not been performed. Existing report content is retained. No database writes or deletions were made.

| Test name | Expected result | Actual result | Status | Error details | Recommended fix / next step |
|---|---|---|---|---|---|
| Landing page and dashboard entry | Landing page loads and Explore opens dashboard. | Browser showed the HarvestIQ landing page; Explore opened Overview. The dashboard displayed “Database connected.” | Pass | None observed. | None. |
| Dashboard navigation | Each of six navigation items displays its section. | Overview, Harvest Batches, Crop Management, Storage Monitoring, Spoilage & Loss Assessment, and Market Price Predictions all displayed their matching headings and content. | Pass | None observed. | Add automated browser coverage for future regressions. |
| Resource forms and action controls | Resource pages show appropriate forms and controls. | Each of the five resource pages rendered an Add form and table area. Forms were not submitted, and Edit/Delete were not activated because no isolated test database is configured. | Partially verified | No writes were attempted. | Repeat on an isolated test database to exercise submit, edit, and delete safely. |
| Loading and empty/error UI states | Loading, empty, and error states behave correctly. | Initial dashboard data loaded and existing records appeared. No empty or error state was triggered; a controlled API outage was not simulated. | Blocked | State transitions require a controlled test condition; none was induced. | Add frontend tests with mocked success, empty, and error responses. |
| Browser console | No JavaScript errors during navigation. | Browser console returned no errors or warnings captured during page entry and section navigation. | Pass | None captured. | Keep browser smoke test in regression checks. |
| Frontend API/data behavior | Dashboard reads records from Express through configured API path. | Dashboard rendered counts of 1 for batches, crops, storage readings, and loss assessments. Direct read-only requests to all five collection endpoints returned HTTP 200 and JSON arrays of one record each. The Axios base path and Vite proxy are configured for `/api`. | Pass | Browser performance-resource inspection was unavailable in this session; endpoint data and dashboard rendering were verified separately. | Inspect browser Network panel in a later pass if per-request proxy confirmation is required. |
| Separate test database configuration | Locate a preconfigured isolated database before CRUD mutations. | `server/.env` has only `MONGODB_URI` and `PORT` keys; the configured URI is the application database `harvestiq`. No separate test URI/configuration was present. | Blocked | Writing test fixtures would write into the existing application database, which this task prohibits. | Provide/configure an isolated test database in a future authorized task. |
| CRUD create/read/update/delete persistence | Each resource supports a full round trip on disposable records, then only those records are removed. | Not attempted for crops, batches, storage observations, loss assessments, or market prices. | Blocked | No isolated test database was available. No test records were created; no existing records were modified or deleted. | Repeat all five round trips only after an isolated test database is safely configured. |
| FastAPI endpoint inventory | Verify current service routes. | Started the existing FastAPI app; `/health` returned HTTP 200. `/openapi.json` listed only `/health`. The test process was stopped after verification. | Pass | No prediction route exists. | None until separate prediction-service implementation is approved. |
| Express-to-FastAPI communication | Express makes a request to FastAPI for ML functionality. | No Express client/call path was found, and no prediction endpoint is defined in Express or FastAPI. | Not implemented | Integration is absent. | Define a service contract in a later approved implementation phase. |

### Phase 3 Step 2 result

Browser navigation is verified across all six sections, with no console errors captured. Read-only API responses and existing dashboard data load successfully. CRUD persistence remains **BLOCKED** because no separate test database is configured, and this task forbids test writes to the existing `harvestiq` database. FastAPI exposes only `/health`; Express-to-FastAPI communication remains missing.

**Recommended next development task:** Configure an isolated test database through an explicitly approved test-only configuration, then add automated CRUD round-trip tests for the five resources. Do not point test fixtures at the existing application database.

**Safety confirmation:** No application database writes/deletes, code changes, environment edits, CSV changes, forecasting-document changes, package installations, commits, or pushes occurred during this addendum. The FastAPI process started for endpoint verification was stopped afterward.

## Subsequent isolated CRUD execution result

**Evidence source:** Test results supplied by the project owner. The earlier runtime/browser checks in this report were read-only endpoint checks; they did not verify database write persistence. The following is a later, separate isolated test run.

| Test | Result |
|---|---|
| Command / working directory | `npm test` from `server/` |
| Test file | `test/isolated-crud.test.js` |
| Total tests | 6 |
| Passed / failed | 6 passed / 0 failed |
| Crops | PASS |
| Batches | PASS |
| Storage observations | PASS |
| Loss assessments | PASS |
| Market-price records | PASS |
| Overall isolated CRUD round trip | PASS |
| Database used | Isolated local `harvestiq_test` |

These results verify the CRUD round trips against the isolated test database only. They do **not** verify or claim CRUD behavior against the application `harvestiq` database. The earlier read-only health and GET endpoint checks remain separate results. No additional tests were run while updating this document.

**Recommendation update:** The earlier recommendation to configure an isolated test database is superseded by the reported successful `harvestiq_test` run. Keep production CRUD unverified. Future work can focus on automated browser/UI coverage and any additional API edge cases approved for the isolated suite.
