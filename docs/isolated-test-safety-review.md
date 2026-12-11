# Isolated Test Infrastructure Safety Review

> Historical static review. Its initial sections accurately record that no database connection had yet been opened at that review time. A later isolated execution is recorded below: 11/11 CRUD integration tests passed on local `harvestiq_test`; the normal `harvestiq` database was not used.

**Review mode:** Read-only source inspection. The test suite was not executed and no MongoDB connection was opened. Only this review document was created.

| # | Check | Result | Evidence and review |
|---:|---|---|---|
| 1 | Requires `HARVESTIQ_TEST_MONGODB_URI` | **PASS** | `server/test-support/testDatabase.js:4,6-10` names and requires the test-only variable. Missing/blank configuration throws an explicit error stating that `MONGODB_URI` is not a fallback. |
| 2 | Accepts only exact database name `harvestiq_test` | **PASS** | `server/test-support/testDatabase.js:23-35` extracts and decodes the URI path and rejects every database name other than the exact constant at line 3. |
| 3 | Rejects production database `harvestiq` | **PASS** | `server/test-support/testDatabase.js:30-34` explicitly refuses `harvestiq`; other non-test names are also rejected. |
| 4 | Never reads/falls back to `MONGODB_URI` | **PASS** | Configuration reads only `env[TEST_URI_ENV]` at `server/test-support/testDatabase.js:7`; `TEST_URI_ENV` is the test-specific name at line 4. No fallback expression is present. |
| 5 | Test bootstrap does not start normal application server | **PASS** | `server/test-support/isolatedTestApp.js:5-10` connects through the isolated helper, imports `../src/app`, and listens on an ephemeral port. It does not import `src/server.js`. |
| 6 | Importing test application cannot trigger a production connection | **PASS** | Top-level imports in `server/test-support/isolatedTestApp.js:3` load only the test helper. `server/test/isolated-crud.test.js:5-6` imports helpers but does not call them at module load. The normal auto-start file `server/src/server.js` is not imported. The database helper imports `src/config/db` only inside the guarded function at `server/test-support/testDatabase.js:48-50`; that module exports a connector but does not call it at import time. Actual runtime import behavior was not tested per instruction. |
| 7 | Cleanup is limited to records created in this run | **PASS** | `server/test/isolated-crud.test.js:21` records each successfully returned ID; cleanup iterates only that in-memory list in reverse at lines 82-96 and sends `DELETE /resource/:id` at lines 86-91. The run’s created records are tracked in `createdIds` at lines 46-47. |
| 8 | No collection-wide deletion or drop operations | **PASS** | No `deleteMany`, `dropDatabase`, `dropCollection`, or bulk cleanup call appears in the reviewed test/helper files. Cleanup is ID-specific at `server/test/isolated-crud.test.js:86-91`. |
| 9 | Test payloads comply with current schemas | **PASS (static review)** | Crop payload at `server/test/isolated-crud.test.js:52` has required name. Batch at line 60 has crop reference, date, positive quantity and unit. Storage at line 68 has batch/date and valid humidity/source. Loss at line 73 has batch, positive starting quantity, bounded spoiled quantity and unit; recalculation assertions are at lines 74-75. Price at line 79 has market/date/modal/unit and valid numeric prices. Corresponding Zod/Mongoose schemas are in `server/src/routes/resourceRoutes.js:12-18` and `server/src/models/{Crop,Batch,StorageObservation,LossAssessment,PriceRecord}.js`. The suite was not run. |
| 10 | `npm test` points to the isolated test file | **FAIL** | `server/package.json:7` still maps `npm test` to the placeholder `echo "Error: no test specified" && exit 1`. The isolated suite is configured under the separate script `test:isolated` at line 8. This mismatch is documented only; no file was changed in this read-only review. |

## Safety assessment

The dedicated configuration enforces test-only URI presence, exact database name, a local-host restriction, and no reuse of an already-open Mongoose connection (`server/test-support/testDatabase.js:37-60`). The bootstrap verifies the connected database name before importing the Express app (`server/test-support/isolatedTestApp.js:5-10`). Test cleanup is scoped to IDs returned by successful creates in the current process (`server/test/isolated-crud.test.js:16-35,82-97`).

The isolated command is `npm run test:isolated`, not `npm test`. The requested check that `npm test` invokes the isolated file therefore fails. Because this was a read-only review, the script was not changed. No CRUD tests were run, no database was contacted, and no existing data was modified.

## Phase 3 Step 7: Final Isolated Test Configuration Verification

**Method:** Static inspection only. Neither npm script was executed. No MongoDB connection was opened.

| # | Check | Result | Evidence |
|---:|---|---|---|
| 1 | `npm test` invokes isolated CRUD suite | **PASS** | `server/package.json:7` maps `test` to `node --test test/isolated-crud.test.js`. |
| 2 | `npm run test:isolated` invokes same suite | **PASS** | `server/package.json:8` maps `test:isolated` to the identical command. |
| 3 | `HARVESTIQ_TEST_MONGODB_URI` is mandatory | **PASS** | `server/test-support/testDatabase.js:4,7-10` reads only the test variable and throws if absent or blank. |
| 4 | Only exact `harvestiq_test` database is accepted | **PASS** | `server/test-support/testDatabase.js:3,23-35` extracts the URI database and rejects names other than the exact test name. |
| 5 | Production database `harvestiq` is rejected | **PASS** | `server/test-support/testDatabase.js:30-34` explicitly refuses the production name. |
| 6 | No fallback to `MONGODB_URI` | **PASS** | `server/test-support/testDatabase.js:7-9` reads `TEST_URI_ENV` only; there is no `MONGODB_URI` read or fallback. |
| 7 | Test bootstrap is independent of normal server | **PASS** | `server/test-support/isolatedTestApp.js:5-10` imports `src/app` after the test connection is validated; it does not import or start `src/server.js`. |
| 8 | Cleanup is restricted to current-run records | **PASS** | `server/test/isolated-crud.test.js:21,46-47,82-97` tracks returned create IDs and deletes only those IDs in `finally`, then verifies absence. |
| 9 | No destructive database-wide operations | **PASS** | Static review of `server/test/isolated-crud.test.js` and `server/test-support/*.js` found no collection-wide deletion, `dropDatabase`, `dropCollection`, or unrestricted `deleteMany`. Cleanup is per-ID at `server/test/isolated-crud.test.js:86-91`. |

The prior check 10 (`npm test` script target) is now resolved and passes. This final verification was not a runtime test. No CRUD suite or database operation was run.

## Subsequent Isolated CRUD Execution Evidence

An earlier execution of the isolated CRUD suite was subsequently reported by the project owner. This is separate from the preceding static configuration review, which did not run tests, and from the earlier read-only runtime GET checks.

- Command: `npm test`
- Working directory: `server/`
- Test file: `test/isolated-crud.test.js`
- Result: **6 total, 6 passed, 0 failed**
- Crops: **PASS**
- Batches: **PASS**
- Storage observations: **PASS**
- Loss assessments: **PASS**
- Market prices: **PASS**
- Overall isolated CRUD round trip: **PASS**
- Target database: isolated `harvestiq_test`

The prior check of `npm test` remains correctly recorded as a static configuration PASS after the script fix. That historical six-test execution demonstrates isolated CRUD behavior only; production database `harvestiq` CRUD was not tested. A subsequent run passed **11/11** against `harvestiq_test`; no normal-database records were modified.
