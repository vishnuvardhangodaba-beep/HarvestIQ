# HarvestIQ Smart Storage Implementation Plan

> Historical plan based on the earlier storage audit. The described missing simulator, charts, thresholds, and warning functionality has since been implemented; retain this document as design history. See [`smart-storage-monitoring-implementation-report.md`](smart-storage-monitoring-implementation-report.md) for the implementation summary.

**Purpose:** Plan the next storage module work from the existing source and `docs/smart-storage-module-audit.md`.<br>
**Status:** Planning only; no code, schema, environment, database, or forecasting files were changed.

## Baseline and design principles

The current storage module is a React CRUD view configured in `client/src/App.jsx`. It talks to the generic Express resource route at `/api/storage-observations`; `server/src/models/StorageObservation.js` stores observations linked to a required `Batch` reference. Crop records already have optional `recommendedStorage` temperature and humidity range fields in `server/src/models/Crop.js`. The client has Recharts installed, though no chart currently uses it.

Implement each stage incrementally and preserve the existing observation CRUD contract. New fields should be optional or introduced with a compatible migration/backfill plan. Keep timestamps and readings tied to the relevant batch, and label measurement provenance in the UI and API. Treat simulated data as simulated. Treat rule-based threshold alerts as rule outputs, never as AI predictions. Add AI only after suitable observed data and evaluation are available.

### Crop recommendation sourcing rule

Do not populate crop thresholds from guesses, generic web snippets, or the simulator. Before enabling a threshold for a crop, obtain a crop- and context-appropriate recommendation from a verifiable agricultural authority or peer-reviewed/extension source (for example, investigate relevant ICAR institutes, agricultural universities, or government post-harvest guidance). Record the exact source title, organization, URL or publication reference, access/review date, applicable crop/variety and conditions, units, and any caveats. Have the project owner/domain adviser review the recommendation. If no adequate source is found, leave the range unset and show “No verified range configured”; do not emit an in-range/out-of-range judgment.

## Stage 1 — Sensor simulation with clearly labeled simulated readings

**Goal:** Demonstrate end-to-end observation flow before physical IoT hardware exists, without suggesting the values came from real sensors.

### Frontend changes

- Add an explicitly named **Simulator** panel with a persistent “SIMULATED DATA” label on every generated reading, row, and chart tooltip.
- Make the user select an existing batch and simulation duration/cadence; show a preview and require an explicit start action.
- Separate simulator records from manual observations with an unambiguous source badge. Keep ordinary manual-entry CRUD unchanged.
- Provide a clear stop/reset control for the simulator session and explain that values are for development/demo only.

### Backend/API changes

- Add a simulator-only service and route, separate from the normal device ingestion route.
- Use bounded, deterministic generation (for example, a fixed scenario/seed and documented profile) rather than opaque random values. The simulator profile is not an agricultural truth claim.
- Reject unauthorized/invalid batch IDs, cap the number and frequency of generated readings, and require the environment to explicitly enable simulation.
- Store readings through the existing storage observation persistence path, but mark them `simulated` and include a simulation/session identifier. Never label them `sensor`.

### Database changes

- Existing `source` permits `manual`, `sensor`, and `import`, but not `simulated`. Add an explicit source value plus optional simulator/session metadata in an additive-compatible way; verify Mongoose enum and Zod schema remain aligned.
- Consider a `simulationRunId` and scenario/version fields for auditability. Do not overwrite existing records or relabel prior records.

### Likely files

- `client/src/App.jsx` (or new `client/src/components/storage/` and `client/src/pages/` modules to avoid further growth in the monolithic view)
- `client/src/App.css` or scoped storage styles
- `server/src/routes/resourceRoutes.js` and a dedicated storage/simulator route module
- New `server/src/services/storageSimulator.js`
- `server/src/models/StorageObservation.js`
- New `server/src/validators/storage.js` if validation is extracted

### Dependencies

- No new package is required for a basic server-side simulator; use existing Node.js, Express, Mongoose, and Zod.
- No chart dependency change is needed.

### Testing requirements

- Unit-test deterministic output, configured bounds/cadence, and disabled-by-default behavior.
- API-test valid/invalid batch IDs, request caps, source metadata, and simulator-only authorization/configuration.
- Verify manual records and existing CRUD still work unchanged.
- Confirm simulator records are visibly labeled and cannot be confused with physical sensor readings.

### Risks to existing functionality

- Extending the source enum incorrectly could reject old or new observations; update Mongoose and Zod together.
- Simulated records could contaminate analytics or future training. Require default filters to distinguish/exclude simulation, and preserve provenance in every export.
- Writing simulator rows into the normal database could create unwanted data. Keep the simulator explicitly opt-in and use a development/test database for demonstrations where possible.

## Stage 2 — Temperature and humidity monitoring

**Goal:** Make the latest actual observation and data freshness visible while preserving manual entry.

### Frontend changes

- Add latest temperature and humidity cards for a selected batch/location, each showing reading time and source.
- Display “No reading”, “stale reading”, or “simulated reading” distinctly; never display a missing value as zero.
- Provide batch/date/source filters and make it clear whether values are manual, simulated, imported, or device-reported.
- Keep the existing create/edit/delete form and table available.

### Backend/API changes

- Add query filtering to the storage list API (batch, time range, source, and limit/cursor) with validation and bounded limits.
- Add a summary/latest endpoint only if it avoids repeated client-side scans and documents its filtering behavior.
- Return source and observation timestamp with every summary so the UI can show provenance and freshness.

### Database changes

- No required schema change for manual monitoring: `temperatureC`, `humidityPct`, `observedAt`, and `source` already exist.
- Add indexes only after query patterns are measured; existing `batch` and `observedAt` indexes are present.

### Likely files

- `client/src/App.jsx` or new storage components under `client/src/components/storage/`
- `client/src/services/api.js` (only if a typed/wrapped storage API helper is introduced)
- `server/src/routes/resourceRoutes.js` or a dedicated `server/src/routes/storageRoutes.js`
- `server/src/models/StorageObservation.js` only if query indexes or provenance fields are justified

### Dependencies

- Existing React, Axios, Express, Mongoose, and Zod are sufficient.

### Testing requirements

- Test filters, invalid dates, bounded pagination, ordering, empty results, and records with missing temperature/humidity.
- Verify timestamps and source badges for manual and simulated records.
- Test the dashboard behavior when storage requests fail independently of other resources.

### Risks to existing functionality

- Current generic list route returns only the newest 250 observations. A monitoring view must not imply that this cap is full historical coverage.
- New filters must preserve the unfiltered list behavior used by the existing CRUD page.
- Time zone formatting can shift dates; use a consistent API convention (UTC instants) and explicit display-zone behavior.

## Stage 3 — Historical charts using the existing Recharts dependency

**Goal:** Show recorded temperature/humidity trends over time, with gaps and provenance visible.

### Frontend changes

- Create reusable temperature and humidity time-series components using Recharts (`ResponsiveContainer`, line/area chart, axes, tooltip, legend).
- Filter by batch and date range; indicate unit, observation count, source mix, and displayed period.
- Render null/missing intervals as gaps instead of interpolating or drawing invented continuity.
- Label simulated points and distinguish them visually; provide accessible text/table alternatives and responsive sizing.

### Backend/API changes

- Extend the storage query API or add an aggregation endpoint that returns observations in chronological order for the requested batch/window.
- Define sampling/downsampling only when needed, and document the method. Do not average away spikes without retaining access to underlying observations.
- Return pagination/completeness metadata so the UI can disclose truncation.

### Database changes

- No schema change is required for basic history charts.
- Assess compound index support for `{ batch, observedAt }` based on query plans and data volume before adding it.

### Likely files

- New `client/src/components/storage/TemperatureChart.jsx`
- New `client/src/components/storage/HumidityChart.jsx`
- New shared chart/tooltip component and storage styles
- `client/src/App.jsx` (mount chart view)
- Storage API route/service and potentially `server/src/models/StorageObservation.js` for index declaration

### Dependencies

- Reuse installed `recharts`; do not install another charting library.

### Testing requirements

- Unit-test data ordering and transformation, including duplicate timestamps, null readings, empty windows, and source markers.
- Component-test no-data/loading/error states, responsive layout, tooltip labels, and simulated/manual distinction.
- API-test time-window filtering and completeness/pagination metadata.

### Risks to existing functionality

- Rendering all observations can become slow; query limits and downsampling must be explicit.
- Aggregation can hide short threshold excursions. Alerts must evaluate underlying readings or documented duration windows, not only chart aggregates.
- Chart scaling and missing data can mislead; show units and gaps honestly.

## Stage 4 — Configurable crop-specific storage thresholds

**Goal:** Apply only reviewed, sourced ranges to the crop linked through each batch.

### Frontend changes

- Add a crop storage-guidance editor or focused management view for temperature/humidity minimum and maximum ranges.
- Require units, source reference, review date, applicability notes, and reviewer status before activating a range.
- Show an unconfigured state instead of default values where guidance is missing or unreviewed.
- In monitoring, show the applicable range and the source alongside a reading; do not present the range as a prediction.

### Backend/API changes

- Validate min ≤ max, allowed units, and required citation/provenance when a range is marked verified/active.
- Resolve crop from observation → batch → crop; return the range and its source with monitoring summaries.
- Preserve existing crop CRUD payload compatibility; reject incomplete active threshold configurations with actionable validation messages.

### Database changes

- The `Crop.recommendedStorage` object already has optional temperature/humidity bounds and a `source` string.
- Extend it additively with source title/reference, URL, reviewed date, applicability (such as storage conditions), and verification status as needed. Existing unspecified ranges remain unset/unverified.
- Decide whether a separate versioned guidance collection is needed if history/audit of threshold changes is required. Do not silently rewrite historical observations or alert decisions when guidance changes.

### Likely files

- `client/src/App.jsx` and new crop/storage guidance components
- `server/src/models/Crop.js`
- `server/src/routes/resourceRoutes.js` or crop-specific routes and validators
- New validation/service code under `server/src/validators/` and `server/src/services/`
- Documentation for each verified source and approved crop range

### Dependencies

- Existing stack only. No numeric/configuration package required.
- Agricultural source review is a prerequisite, not a software dependency.

### Testing requirements

- Test missing/unverified range behavior, bound ordering, units, citation requirements, and crop/batch resolution.
- Test compatibility with existing crop documents lacking `recommendedStorage` fields.
- Add source attribution and review-status UI tests.

### Risks to existing functionality

- Incorrect or overly broad recommendations could produce harmful storage decisions. Do not invent values; require authoritative, crop- and context-specific review.
- Updating guidance changes alert interpretation. Version guidance and retain enough context to explain past alerts.
- Existing crop CRUD may submit partial nested objects; validators must support old records while enforcing requirements only on activation.

## Stage 5 — Storage condition alerts

**Goal:** Produce explainable rule-based alerts when verified thresholds are exceeded, with an auditable lifecycle.

### Frontend changes

- Add an alerts panel with severity, crop/batch, measured value, verified range/source, observation time, duration, and status.
- Provide acknowledge/resolve actions and filter by open/resolved/severity/batch.
- Describe alerts as threshold-based rules. Clearly separate them from future model-derived risk estimates.
- Show alert delivery status; do not claim notifications were sent unless delivery is implemented and confirmed.

### Backend/API changes

- Implement a deterministic alert evaluator using active verified guidance and source-quality rules.
- Define threshold duration, hysteresis/cooldown, missing/stale reading behavior, duplicate suppression, and re-evaluation behavior before implementation.
- Add protected list/acknowledge/resolve endpoints and idempotent alert creation.
- Evaluate on observation ingestion or a scheduled worker; select one approach and make failure/retry behavior explicit.

### Database changes

- Add a `StorageAlert` model/collection with references to batch/crop and triggering observation(s), rule/guidance version, observed value, threshold, severity, status, created/updated/acknowledged/resolved timestamps, and explanation.
- Keep a record of the exact rule/guidance used so later changes do not rewrite the alert rationale.

### Likely files

- New `server/src/models/StorageAlert.js`
- New alert routes, validators, and `server/src/services/storageAlertService.js`
- `server/src/app.js` route mount
- New frontend alert list/detail components and storage dashboard integration
- Tests for evaluator and alert lifecycle

### Dependencies

- Existing stack is enough for in-app alerts.
- External email/SMS/push delivery is a later opt-in integration with its own credentials and dependency review; it is not required for in-app alerting.

### Testing requirements

- Unit-test boundary values, duration, hysteresis, stale/missing/simulated input policy, duplicate suppression, and re-evaluation.
- Integration-test alert creation and acknowledgement using the isolated `harvestiq_test` database only.
- Verify simulated observations cannot trigger production-like alerts unless an explicitly marked demo mode is active.
- Verify alert explanations retain the threshold source/version.

### Risks to existing functionality

- Noisy alerts can undermine trust; thresholds and persistence rules need domain review.
- A scheduler or ingestion hook can duplicate alerts or block CRUD if coupled poorly. Make evaluation idempotent and non-blocking.
- Alerts without retained guidance provenance are difficult to explain after thresholds change.

## Stage 6 — Future integration with physical IoT sensors

**Goal:** Accept authenticated, attributable, validated readings from real hardware without confusing them with manual or simulated observations.

### Frontend changes

- Add device registry/status views (device, assigned storage/batch, last-seen, connection state, firmware/calibration metadata where available).
- Clearly label actual hardware readings and expose device identity and capture time.
- Keep simulator and sensor records visually distinct; allow filters by source/device.

### Backend/API changes

- Design an authenticated ingestion endpoint or message-broker consumer with per-device credentials, replay protection, rate limits, payload versioning, idempotency keys, and input validation.
- Normalize units/time zones, retain device-reported time and server-received time, and define clock-skew handling.
- Track device heartbeat and failures. Keep hardware transport adapter separate from storage CRUD and alert evaluation.
- Add authorization before exposing device management or ingestion publicly.

### Database changes

- Add a `StorageDevice` model with owner/identifier, assigned location/batch, capabilities, credential reference (never plaintext secret), status, and last-seen metadata.
- Add optional `deviceId`, `deviceObservedAt`, `receivedAt`, `measurementUnit`, and idempotency metadata to observations as justified.
- Store secrets in an approved secret store/environment configuration, never in source control or observation documents.

### Likely files

- New device model, ingestion route/adapter, validator, and service under `server/src/`
- `StorageObservation.js` for additive provenance fields
- New frontend device management/status components
- `server/src/app.js` route mounting and security middleware/config
- Deployment configuration/docs for selected hardware protocol

### Dependencies

- No IoT vendor or broker dependency should be selected until the physical device/protocol is known.
- A broker client or provider SDK may be needed later; evaluate maintenance, security, license, and deployment fit before adding it.

### Testing requirements

- Test authentication failures, replay/duplicate payloads, rate limits, malformed readings, clock skew, unit conversion, and device revocation.
- Use mocked hardware payload fixtures for unit tests; do not present fixtures as live sensor data.
- Conduct end-to-end testing with actual devices only in an explicitly selected test environment.

### Risks to existing functionality

- Exposed device credentials can compromise the database; store hashes/references safely and rotate credentials.
- Network retries can create duplicate observations; idempotency is required.
- Sensor clocks, calibration, unit differences, and outages can make readings misleading; preserve raw provenance and quality flags.
- Device ingestion traffic may overload the generic API; rate limits, batching, and retention policies may be needed.

## Stage 7 — Future AI-based spoilage-risk and shelf-life prediction

**Goal:** Add validated, separately labelled predictions only after the project has enough trustworthy observation and outcome data.

### Frontend changes

- Add a dedicated prediction panel that identifies output as **ML prediction**, includes model/version, prediction time, input coverage, uncertainty/confidence where calibrated, and explanation/limitations.
- Keep threshold alerts and predictions in separate components, labels, APIs, and status states.
- Show “not enough data” or “model unavailable” rather than fabricating a result.

### Backend/API changes

- Integrate Express with the separate FastAPI service through a typed, timeout-bounded client; validate request and response schemas and handle service unavailable/model version mismatch.
- Define prediction request inputs from batch, verified crop metadata, and quality-checked observation history. Avoid leaking secrets or sending unrelated records.
- Store outputs in the existing generic `Prediction` model only if its schema can preserve model identity, version, input snapshot, prediction type, and explanations; otherwise propose an additive extension.
- Keep feature calculation and model inference versioned and reproducible. No prediction endpoint should return placeholder/random values.

### Database changes

- No training dataset should be stored as fabricated observations. Add only operational prediction metadata/results when there is a documented retention and privacy plan.
- Consider linked, timestamped outcome labels (observed spoilage date/quantity or shelf-life outcome) and data-quality status. These are necessary to evaluate predictions and are not currently generated by storage readings alone.

### Likely files

- `client/src/` prediction panel and status components
- `server/src/services/` FastAPI client and prediction orchestration
- New/extended Express prediction route and validators
- `server/src/models/Prediction.js` only if required for traceability
- `ml-service/app/` future inference endpoint and versioned model artifacts
- Separate ML data preparation, evaluation, and model documentation; do not alter the historical tomato price forecasting work as part of storage implementation

### Dependencies

- Existing Axios can call FastAPI from Express; Python ML dependencies are already part of the separate service plan.
- Add no model or inference dependency until the training/evaluation design selects one.

### Testing requirements

- First require data-quality/coverage analysis and a documented target definition.
- Validate time-based and batch-aware train/validation/test splits, leakage prevention, baseline comparison, calibration, and subgroup performance.
- Contract-test Express ↔ FastAPI with mocked responses, then test the actual service in an isolated environment.
- Test no-data, timeout, invalid response, model-unavailable, and uncertainty display paths.
- Do not use the production database for tests; use `harvestiq_test` only.

### Risks to existing functionality

- Sparse or simulated data can create misleading model performance; exclude simulation from training unless the task explicitly studies simulation and labels it.
- Leakage between observations from the same batch or overlapping time windows can overstate accuracy.
- A model trained on one crop, storage type, or geography may not generalize. Scope the user-facing claim to validated populations.
- FastAPI availability must not block existing storage CRUD or manual observation entry.

## Cross-stage delivery safeguards

- Preserve current CRUD routes and fields; use additive changes and compatibility tests.
- Keep raw/manual/simulated/imported/device provenance distinct through API, database, charts, alerts, exports, and future model inputs.
- Use the isolated `harvestiq_test` database for persistence tests; never point tests at the normal `harvestiq` database.
- Add no invented agricultural thresholds. Until a source is reviewed and configured, say no verified recommendation is available.
- Treat data gaps as gaps. Do not interpolate chart data or generate pretend readings unless running an explicit simulator whose outputs remain marked simulated.
- Document each stage's behavior, schema changes, API contract, and rollback approach before implementation.
- Build in the order above: simulation and reliable monitoring first, sourced rules and explainable alerts next, actual device integration when hardware is selected, and ML only after outcome data supports validation.

## Next recommended step

Configure the local PowerShell session for `harvestiq_demo`, run the explicit demo fixture script, then manually verify simulator start/stop, charts, and thresholds in the browser. After configuring `HARVESTIQ_TEST_MONGODB_URI` for local `harvestiq_test`, run the isolated integration suite. Do not use the normal `harvestiq` database for simulation or tests.

## Implementation status — Smart Storage Monitoring MVP

**Updated:** 2026-12-08. The approved implementation now covers Stages 1–5 in source: isolated demo runtime mode, explicit simulated readings, monitoring cards, Recharts history, user-configured thresholds, and derived rule-based warnings. The current database was not connected or modified during implementation.

- Demo startup accepts only a process-scoped local `MONGODB_URI` whose database is exactly `harvestiq_demo`; it does not use the `.env` URI as a fallback. Normal mode accepts only local `harvestiq` and continues to read the existing `.env` when no process override is present.
- The isolated test helper continues to require `HARVESTIQ_TEST_MONGODB_URI` for exact local `harvestiq_test`. The normal server explicitly refuses test mode; automated persistence tests use the isolated bootstrap.
- Simulator generation is disabled unless `HARVESTIQ_ENABLE_STORAGE_SIMULATOR=true`, is independently guarded against any database except `harvestiq_demo`, and creates explicitly labelled `simulated` observations. It does not modify/delete records on stop.
- Crop thresholds are stored separately as user-configured data. They are not populated from the optional crop recommendation fields and are not presented as agricultural advice.
- Threshold warnings are derived from matching observations and user-configured values at analytics request time. They are rule-based, not ML predictions; no external notifications are sent.
- Unit/static verification passed during implementation, but database integration is still pending because `HARVESTIQ_TEST_MONGODB_URI` was unavailable. See `docs/smart-storage-monitoring-implementation-report.md` for exact results and limitations.

Stages 6 (physical IoT integration) and 7 (AI spoilage/shelf-life prediction) remain future work and were not implemented. No tomato forecasting data or documentation was changed.
