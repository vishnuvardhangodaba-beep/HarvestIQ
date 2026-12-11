# HarvestIQ Application Audit

> Historical audit snapshot. Its statements describe the code at that audit date and are superseded for current implementation status by [`final-project-status.md`](final-project-status.md). Keep this snapshot for audit history.

**Audit type:** Read-only source inspection<br>
**Project root:** `<project-root>`<br>
**Scope:** Existing application source, package manifests, project layout, environment-file presence (names only), tests, and Git metadata. No runtime build, database query, package installation, or application mutation was performed. The historical tomato forecasting documentation and CSV were not edited.

## Status definitions

- **Fully implemented:** Evidence in source supports the described scope; runtime operation may still require testing.
- **Partially implemented:** Working source paths exist, but integrations or operational features are missing.
- **Not implemented:** No implementation was found in the inspected project.
- **Needs testing:** Source suggests behavior that should be exercised at runtime; this audit did not claim it works in the running environment.

## 1. Frontend

**Status: Partially implemented; needs testing.**

**Files:** `client/src/App.jsx`, `client/src/services/api.js`, `client/src/App.css`, `client/src/index.css`, `client/src/main.jsx`, `client/vite.config.js`, `client/package.json`.

**Existing functionality and evidence:** `App.jsx` defines the landing page and six dashboard sections: Overview, Harvest Batches, Crop Management, Storage Monitoring, Spoilage & Loss Assessment, and Market Price Predictions. Navigation is implemented with React state and a `#dashboard` hash, rather than a routing library. Overview cards and links switch sections. A generic form/table view supports create, read, edit, delete, refresh, loading, error, and empty states. Axios uses `/api` by default; Vite proxies `/api` to `http://localhost:5000`. `recharts` is installed.

**Missing or incomplete:** There is no dedicated page/component structure for individual modules; they are conditional branches in one large `App.jsx`. The API loader requests all five resource collections in parallel and treats any one failure as a total load error. API lists are capped server-side at 250 without pagination. Section changes do not appear in the URL, direct section links/deep links are absent, and browser back/forward behavior is not implemented. No Recharts usage or charts were found in the frontend source. Price Records is data entry, not a prediction view. No agriculture assistant UI exists. UI behavior, responsive/accessibility details, and runtime API behavior were not tested in a browser during this audit.

**Buttons and navigation:** Sidebar navigation, overview shortcuts, Add, Save, Edit, Delete, Cancel edit, Refresh, dismiss notices, and Back to home have handlers in `App.jsx`. No placeholder `href="#"` action was found to be the primary section navigation; brand anchors prevent default navigation and update the hash/state. Their browser-history semantics still need testing. Delete relies on the browser `confirm()` dialog.

**Recommended next task:** Add focused frontend integration tests for navigation, empty/error/loading states, each resource form, validation responses, and CRUD flows. Then split the single-file dashboard into maintainable page/form/table components without changing the current API contract.

## 2. Storage Monitoring

**Status: Partially implemented; needs testing.**

**Files:** `client/src/App.jsx`; `server/src/routes/resourceRoutes.js`; `server/src/models/StorageObservation.js`.

**Existing functionality and evidence:** The UI accepts batch, observation date, temperature, humidity, location, notes, CO₂, light, storage type, and a source label (`manual`, `sensor`, `import`). The generic CRUD API maps `/api/storage-observations` to the Mongoose model. The schema stores readings and source label; humidity is bounded 0–100. Records can be listed, created, read by ID, updated, and deleted through generic routes.

**Data origin:** No sensor SDK, device ingestion route, import processor, polling, or telemetry integration was found. The UI accepts user-entered values. A user can select `sensor` or `import`, but that field is only a stored source label and does not establish that readings came from a real sensor. It is not possible to classify saved readings as genuine sensor data from this implementation alone.

**Missing functionality:** Sensor/device authentication and ingestion, import validation, timestamp/time-zone policy, thresholds/alerts, charts, quality checks for implausible temperature values, and verified provenance. No environmental monitoring dashboard beyond CRUD was found.

**Recommended next task:** Keep manual readings explicitly identified as manual, then design and test a traceable ingestion contract before representing any reading as sensor-generated.

## 3. Spoilage and Post-Harvest Loss

**Status: Partially implemented; needs testing.**

**Files:** `client/src/App.jsx`; `server/src/routes/resourceRoutes.js`; `server/src/models/LossAssessment.js`; `server/src/models/Prediction.js`.

**Existing functionality and evidence:** The UI records batch, assessment date, harvested quantity, spoiled quantity, unit, reason, and observed/estimated source. The backend Zod schema requires a positive starting quantity and either spoiled or saleable quantity, validates bounds, and calculates `lossQuantity` and `lossPct` on create and update. The Mongoose schema stores these values. The UI explicitly describes the percentage as a calculation from entered measurements, not an AI prediction.

**Logic type:** The loss percentage is a deterministic rule/calculation: loss quantity divided by starting quantity times 100, rounded to two decimal places. It is not ML or generative AI. No spoilage-risk classifier or shelf-life model is connected.

**Missing functionality:** The UI requires `spoiledQuantity`, while the API also supports the alternative `saleableQuantity`; rejected quantity exists in the schema/API but is not exposed in the current form. Consistency rules among saleable, spoiled, and rejected quantities are incomplete (the validator bounds either spoiled or saleable against starting quantity but does not reconcile their sum or rejected quantity). No prediction service, evidence-backed risk guidance, or tests for boundary cases were found.

**Recommended next task:** Align the form and validation contract, define quantity reconciliation rules with the user, and add tests for zero, maximum, partial, and estimated/observed cases before extending the module.

## 4. Generative AI Agriculture Assistant

**Status: Not implemented.**

**Files inspected:** `client/src/App.jsx`, `server/src/routes/*`, `server/src/services/` (empty), `ml-service/app/main.py`.

**Evidence:** No assistant/chat UI, chat endpoint, model client, prompt/resource layer, or provider configuration was found. The only FastAPI route is `/health`. The generic `Prediction` resource stores caller-supplied prediction content but does not generate it. No OpenAI, Gemini, Anthropic, or other LLM integration was found in application source.

**Required for a functional assistant:** Define supported agricultural questions and safety boundaries; choose and configure a model provider without exposing keys; implement a backend service and authenticated/validated chat endpoint; add source-grounded retrieval from vetted agricultural references; return citations and uncertainty; protect against prompt injection and unsafe advice; add rate limits, privacy controls, audit logging, and tests; build a chat UI that distinguishes sourced guidance from model-generated text. These pieces are not present today.

**Recommended next task:** Write a product/data-source design for a grounded agriculture assistant before implementing an LLM connection.

## 5. Express Backend

**Status: Partially implemented; needs testing.**

**Files:** `server/src/app.js`, `server/src/server.js`, `server/src/config/db.js`, `server/src/routes/healthRoutes.js`, `server/src/routes/resourceRoutes.js`, `server/src/models/*.js`, `server/package.json`.

**Existing functionality and evidence:** Express mounts `/api/health` and generic CRUD routes for crops, batches, storage observations, loss assessments, price records, and predictions. Zod validates request bodies and IDs. Errors are mapped for Zod, Mongoose validation/cast, duplicate key, and generic server failures. Mongoose connects using `MONGODB_URI`; startup creates missing model collections. Health returns 200 when MongoDB is connected and 503 otherwise. No separate controllers, services, middleware, or validators were found; the corresponding directories are empty and route logic is centralized in `resourceRoutes.js`.

**Incomplete endpoints/behavior:** No prediction/inference endpoint, assistant endpoint, pagination/filtering, authorization, authentication, or ownership model was found. Generic list returns at most 250 newest records. The price validator defaults currency to `INR` and requires a caller-supplied `unit`; it does not establish the unit of historical data. Price minimum/modal/maximum ordering is not cross-validated. Loss validation has the quantity reconciliation gap described above. CORS is unrestricted (`cors()` with defaults); no rate limit or request-size policy beyond Express defaults was identified. On Mongo connection failure the process logs an error and continues listening, leaving health degraded; operational policy should be explicit.

**Recommended next task:** Add endpoint-level tests and tighten API policy (CORS, payload limits, pagination, cross-field validation, auth requirements) before exposing the service beyond local development.

## 6. Python FastAPI Service

**Status: Not implemented for ML; health scaffold only.**

**Files:** `ml-service/app/main.py`, `ml-service/requirements.txt`, `ml-service/.env.example`.

**Existing functionality and evidence:** `main.py` creates a FastAPI app and exposes `GET /health`, returning a static service-health message. Pandas, NumPy, scikit-learn, and joblib are listed in requirements.

**ML functionality and communication:** No trained model loading, preprocessing pipeline, prediction endpoint, or model metadata route was found. No Express HTTP client or call to the FastAPI service exists. Thus Express does not communicate with FastAPI in the inspected source. Installed/listed ML libraries alone do not indicate ML functionality.

**Recommended next task:** After the data blockers are resolved, define a versioned request/response contract and service-to-service configuration, then implement a small verified prediction endpoint with model provenance and tests. Do not return placeholder predictions.

## 7. Database and persistence

**Status: Partially implemented; live database state needs testing.**

**Files:** `server/src/config/db.js`, `server/src/models/Crop.js`, `Batch.js`, `StorageObservation.js`, `LossAssessment.js`, `PriceRecord.js`, `Prediction.js`, and `server/src/routes/resourceRoutes.js`.

**Schemas / expected collections:**

| Model | Main stored fields | Persistence path |
|---|---|---|
| Crop | Name, category, varieties, recommended storage ranges/source | CRUD `/api/crops` |
| Batch | Crop reference, variety, harvest date, location, quantity/unit, maturity/quality/notes | CRUD `/api/batches` |
| StorageObservation | Batch reference, timestamp, temperature, humidity, CO₂, light, storage type, location, notes, source label | CRUD `/api/storage-observations` |
| LossAssessment | Batch reference, date, starting/saleable/spoiled/rejected quantities, calculated loss and percent, unit, reason, source | CRUD `/api/loss-assessments` |
| PriceRecord | Crop/name, market, region, date, min/max/modal values, currency, unit, source identifiers | CRUD `/api/price-records` |
| Prediction | Batch, feature, supplied prediction object, type, unit, model metadata, input snapshot, explanation | Generic CRUD `/api/predictions`; no prediction generation |

The collection names are derived by Mongoose from model names and collection creation is attempted on backend startup. Source code supports saving and retrieving these resources. The frontend fetches the five operational resource lists (crops, batches, storage observations, loss assessments, and price records); it does not fetch or display predictions. No live MongoDB inspection was performed, so actual collection contents, connection state, and persistence behavior are **not verified by this audit**.

**Recommended next task:** Add isolated persistence/API integration tests against a disposable test database and verify that production data cannot be touched by test setup.

## 8. Project quality, tests, security, and Git

**Status: Partially implemented; needs testing.**

**Structure:** `client/`, `server/`, `ml-service/`, `data/`, `notebooks/`, `scripts/`, `docs/`, `output/`, and `tmp/` are present. Frontend source is concentrated in `App.jsx`; Express CRUD logic is concentrated in one route module. `controllers/`, `middleware/`, `services/`, and `validators/` exist but are empty. Build output (`client/dist/`) and temporary PDF files are present in the project tree; their role and whether they should be versioned should be reviewed.

**Dependencies:** React 19, Vite 8, Axios, Recharts; Express 5, Mongoose 9, CORS, dotenv, Zod, nodemon; FastAPI, Pandas, NumPy, scikit-learn, joblib. Recharts is currently unused in inspected frontend source.

**Tests:** No application test files or configured frontend/Python test runner were found in the inspected source. The server `npm test` script is a placeholder that prints “Error: no test specified” and exits with failure. Dependencies include no visible test framework configuration. `npm run lint` exists for the frontend, but it was not run.

**Security/configuration:** Root `.gitignore` excludes `.env`, `.env.*` (except examples), dependency folders, Python virtual environments, caches, build output, and logs. A `server/.env` file exists; its contents were intentionally not read or reported. No authentication or authorization middleware was found. CORS allows all origins by default. No secrets were printed or changed.

**Git status:** Git could not report a status: `git status --short` returned “fatal: not a git repository”, and `git rev-parse --show-toplevel` also failed. The workspace root has no `.git` directory. Therefore tracked/untracked/modified state cannot be established from this folder; no commit or push occurred.

**Recommended next task:** Establish/locate the intended repository metadata, then add automated backend/frontend/ML-service tests and a documented local verification workflow. Review generated artifacts and security controls before deployment.

## Overall assessment

**Overall completion: early functional prototype, not a complete AI platform.** The project has a working-looking CRUD architecture in source for crop, batch, storage, loss, and market-price records, plus service health scaffolds. This audit did not run the app or verify a live database, so source implementation should not be read as runtime certification.

### Working modules evidenced in source

- React landing page and state-driven dashboard navigation.
- Axios client and Vite development proxy configuration.
- Express health endpoint and generic resource CRUD handlers with request validation.
- Mongoose schemas and connection/collection initialization code.
- Manual storage observation entry and Mongo-backed CRUD path (sensor ingestion is absent).
- Deterministic loss-percentage calculation from user-entered quantities.
- FastAPI health endpoint.

### Incomplete or absent modules

- Actual temperature/humidity sensor or data import integration.
- Spoilage-risk and shelf-life ML predictions.
- Tomato market-price model and prediction API.
- Express-to-FastAPI integration.
- Generative AI agriculture assistant.
- Frontend charts/analytics despite Recharts dependency.
- Authentication, authorization, robust pagination, and a configured test suite.
- Runtime verification of MongoDB collections and application flows.

### Missing integrations

- React → ML predictions (no prediction UI/API call).
- Express → FastAPI (no client/call contract).
- Sensor/import source → storage observations.
- Assistant UI → grounded LLM/retrieval service.
- Automated tests across UI, Express/Mongo, and FastAPI.

### Recommended development order

1. Resolve the historical dataset blockers already documented in the forecasting strategy; do not change that work during this audit.
2. Establish automated tests for current CRUD and loss calculations; verify database behavior with a disposable test database.
3. Add API pagination, cross-field validation, authentication/authorization requirements, and deployment-safe CORS/payload policy.
4. Implement sensor/import provenance only after defining source contracts and validation.
5. Prepare a reproducible, approved market-price preprocessing and chronological evaluation pipeline.
6. Train and validate a real forecasting model; expose it through FastAPI with model/version metadata.
7. Integrate Express with FastAPI and add a frontend forecast view that clearly displays model provenance and limitations.
8. Design and implement the source-grounded agriculture assistant as a separate feature.

**Immediate next task:** Add and run backend integration tests for the existing CRUD routes and loss calculation using an isolated test database. This validates the current application foundation before new AI capabilities are added.

## Audit limits

This report reflects static source inspection only. No browser session, frontend build, backend server, FastAPI server, MongoDB collection, external AI provider, or live sensor was exercised. Runtime claims require a separate approved test pass.
