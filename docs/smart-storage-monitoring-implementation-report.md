# HarvestIQ Smart Storage Monitoring MVP — Implementation Report

**Date:** 2026-12-08<br>
**Scope:** Smart Storage Monitoring MVP (simulator, monitoring, charts, user-configured thresholds, and rule-based warnings).<br>
**Database access during this task:** None. No database connection, fixture seeding, or database writes were performed.

## Architecture

The app retains a single-database connection per backend process. `server/src/config/runtimeMode.js` validates mode and target before a connection attempt:

| Mode | Accepted URI source | Accepted target |
|---|---|---|
| `normal` (default) | Process `MONGODB_URI`, otherwise existing `server/.env` value | Local `harvestiq` only |
| `demo` | Explicit process-scoped `MONGODB_URI` only; `.env` is never a fallback | Local `harvestiq_demo` only |
| `test` | `HARVESTIQ_TEST_MONGODB_URI` only | Local `harvestiq_test` only |

The normal server refuses to start in test mode; test runs continue through the independent `server/test-support/isolatedTestApp.js` bootstrap. Mismatched modes/URIs fail before connecting. The simulator checks both its enabled flag/runtime mode and the active Mongoose database name before each generated write.

Flow: Storage Monitoring React view → Axios → dedicated simulator, threshold, and analytics endpoints mounted before the existing generic resource routes → Mongoose models → the one database selected at server startup. The existing manual storage CRUD remains in the generic `/api/storage-observations` route.

No production records are copied, synchronized, deleted, or changed by this implementation. Demo fixtures are created only if a user explicitly runs the seed script while in guarded demo mode. The threshold model disables automatic collection/index creation; its unique crop index is created only when a user explicitly saves thresholds.

## Implemented features

### Simulator

- Start/stop/status endpoints and a Storage Monitoring simulator panel.
- Requires `HARVESTIQ_ENABLE_STORAGE_SIMULATOR=true`, runtime mode `demo`, and active database name `harvestiq_demo`.
- Requires an existing batch in the demo database. Uses deterministic, bounded illustrative variation around user-selected baseline values; those values are not crop recommendations.
- Generated observations have `source: "simulated"`, a run ID, sequence number, profile version, and `SIMULATED` note. They are never labelled as hardware sensor records.
- One active run per backend process; synchronous run reservation, one in-flight writer, monotonic sequence numbers, interval/duration/reading caps, and request validation prevent overlapping or unbounded local generation.
- Stop, maximum count, duration timeout, and server shutdown clear timers. Stop does not delete observations.
- Manual CRUD cannot create, edit, or delete simulator-owned records through its generic endpoints. Existing manual CRUD remains available.

The simulator is intended for one local backend process. It is in-memory and does not coordinate leases across multiple server replicas; do not run multiple demo backend instances concurrently.

### Monitoring and historical analytics

- Batch selector, latest valid temperature/humidity, selected batch, last observation time, simulator status, and provenance badges.
- Period filters: 24 hours, 7 days, 30 days, or all available. API caps each response at the newest 2,000 observations and returns a truncation indicator.
- Recharts temperature and humidity line charts use actual stored observations. Invalid dates are excluded; invalid/missing numeric values remain gaps, not interpolated values. Simulated points/tooltips are labelled.
- Dashboard refreshes storage data while simulation is active. Loading, empty, and error states are present.

### Thresholds and warnings

- Crop-associated thresholds are explicitly classified `user-configured`; they are not inferred from the optional `Crop.recommendedStorage` fields.
- Inputs are checked for numeric bounds and min ≤ max. The numeric input bounds are data-entry validation only, not agricultural thresholds.
- Analytics returns warnings for readings that exceed configured bounds. Warnings are labelled **RULE BASED · NOT AI** and include value, bound, unit, time, and source.
- Warnings are derived on each analytics read and are not persisted as alert documents. No email/SMS/push service is included.
- No threshold is pre-populated. Empty configuration produces no warning and the UI explains that a user value must be configured.

## Demo fixture and PowerShell setup

The seed script creates only a clearly named demo crop and demo batch in `harvestiq_demo`. It is explicit and idempotent for those fixture values; it never reads or copies records from `harvestiq`.

In a dedicated PowerShell terminal, run:

```powershell
Set-Location "<project-root>\server"
$env:HARVESTIQ_RUNTIME_MODE = "demo"
$env:MONGODB_URI = "mongodb://127.0.0.1:27017/harvestiq_demo"
$env:HARVESTIQ_ENABLE_STORAGE_SIMULATOR = "true"
npm run demo:seed
npm run dev
```

The three environment settings apply only to that PowerShell process and its child processes. They do not edit `.env` or global settings. The server validates the process URI before loading the app or connecting. If validation or the demo DB connection fails, demo server startup stops.

In a second terminal:

```powershell
Set-Location "<project-root>\client"
npm run dev
```

Open the Vite URL printed in that terminal, select **Storage Monitoring**, choose the `DEMO DATA` batch, configure optional user thresholds, then start the simulator. Stop it from the same panel. Generated observations remain in `harvestiq_demo`.

### Returning to normal mode

Stop the demo backend with `Ctrl+C`, close its PowerShell terminal, then open a fresh terminal and run:

```powershell
Set-Location "<project-root>\server"
npm run dev
```

With no demo process variables in the fresh terminal, normal mode reads the unchanged `server/.env` and accepts only `harvestiq`. Demo records remain isolated in `harvestiq_demo`.

## Files changed

### Backend

- Added `server/src/config/runtimeMode.js` for strict local database target validation.
- Updated `server/src/config/db.js` and `server/src/server.js` for guarded modes and simulator shutdown.
- Added `server/src/models/StorageThreshold.js`.
- Updated `server/src/models/StorageObservation.js` with simulation provenance fields and `simulated` source.
- Added `server/src/services/storageSimulator.js` and `server/src/services/storageIntelligence.js`.
- Added `server/src/routes/storageIntelligenceRoutes.js`; mounted it in `server/src/app.js`.
- Updated `server/src/routes/resourceRoutes.js` to protect simulator-owned observations while retaining manual CRUD.
- Added `server/scripts/seedDemoData.js`.
- Updated `server/package.json`, `server/.env.example`, and `server/test/isolated-crud.test.js`.
- Added unit tests: `server/test/unit/runtimeMode.test.js`, `storageSimulator.test.js`, and `storageIntelligence.test.js`.

### Frontend

- Updated `client/src/App.jsx` and `client/src/App.css` to integrate the monitoring view and simulator provenance with the existing dashboard.
- Added `client/src/components/storage/StorageMonitoringDashboard.jsx` and `StorageHistoryChart.jsx`.
- Added `client/src/utils/storageAnalytics.js` and `client/test/storageAnalytics.test.js`.
- Updated `client/package.json` with a no-database unit-test command.

### Documentation

- Updated `docs/smart-storage-implementation-plan.md` with implementation status.
- Added this report.

No tomato forecasting dataset or forecasting documentation was changed. The existing `.env` was not modified or exposed.

## Verification results

| Check | Result | Evidence / limitation |
|---|---|---|
| Server unit tests | **PASS** | 12 passed, 0 failed. Runtime guard, simulator bounds/provenance/start-stop/concurrency/shutdown, threshold alert behavior. Uses mocks; no MongoDB connection. |
| Client unit tests | **PASS** | 2 passed, 0 failed. Chart sorting, invalid/missing values, and latest valid reading. |
| Vite production build | **PASS** | Build completed. Vite warned that the minified JavaScript chunk exceeds 500 kB; code splitting could reduce it. |
| Frontend lint | **PASS** | `npm run lint` completed with no warnings after fixes. |
| Server syntax checks | **PASS** | Node syntax checks passed for changed backend/test files. |
| Express app import | **PASS** | `require('./src/app')` loaded without connecting to MongoDB. |
| Demo missing-URI startup guard | **PASS** | Subprocess in demo mode with no process URI was rejected before database connection. |
| Isolated MongoDB integration suite | **BLOCKED / NOT RUN** | `HARVESTIQ_TEST_MONGODB_URI` was absent in this execution environment. No fallback database was used. The expanded integration suite must be run later against local `harvestiq_test` only. |
| Browser and live API verification | **NOT RUN** | Requires running services and a configured demo database. Build/unit checks do not claim live dashboard/API integration success. |

The previous six isolated CRUD tests were reported as passing before this implementation; they were not rerun here. The expanded suite now also covers threshold persistence/analytics and verifies that simulation start is rejected on the test database, with cleanup scoped to its own crop/document IDs.

## Remaining limitations and next work

- Run the expanded `npm test` only after `HARVESTIQ_TEST_MONGODB_URI` is configured for local `harvestiq_test`. The suite creates and cleans its own records by ID.
- Start demo mode and explicitly seed the demo fixtures before interactive testing. These actions were not performed here.
- Validate threshold semantics with domain users before anyone treats the warnings as operational agricultural guidance.
- Alert output is request-time derived and can contain multiple warnings for a long period; no acknowledgement/history lifecycle is implemented.
- Simulator state is memory-resident and local-process-only; a process restart stops it. Multi-instance coordination is future work.
- Physical IoT integration, sensor authentication/device management, persistent alert lifecycle, and AI spoilage-risk/shelf-life prediction are not implemented.
