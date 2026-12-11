# Isolated Test Database Setup

**Current status (2026-12-11):** The isolated MongoDB CRUD integration suite completed successfully with **11/11 tests passing** against local `harvestiq_test`. The suite did not use the normal `harvestiq` database. Its cleanup is restricted to IDs created during the test run. The setup and guarded commands below remain the instructions for repeating it safely.

## What the test entry point does

Run the isolated suite from `server/` with either `npm test` or `npm run test:isolated`. Both commands invoke `node --test test/isolated-crud.test.js` using Node's built-in test runner and existing project dependencies. `test:isolated` remains available as an explicit alias; no new packages were installed.

The test path is separate from the normal application server:

- `server/test/isolated-crud.test.js` runs API round trips against an ephemeral Express port.
- `server/test-support/isolatedTestApp.js` starts `src/app.js` only after the test database connection is validated. It never imports or starts `src/server.js`.
- `server/test-support/testDatabase.js` requires `HARVESTIQ_TEST_MONGODB_URI`, validates it, refuses a non-local host or any database other than exactly `harvestiq_test`, and never reads or falls back to `MONGODB_URI`.
- It refuses to reuse an already-open Mongoose connection and verifies the connected database name before serving requests.

The route/model code is shared with the application to exercise the real CRUD behavior, but the normal server entry point and its startup connection are not used. Test setup does not call `dropDatabase`, drop collections, or issue collection-wide deletes.

## Configure the local test database

The existing local MongoDB service is expected at `127.0.0.1:27017`. The test URI must point to a database named exactly `harvestiq_test`:

```text
mongodb://127.0.0.1:27017/harvestiq_test
```

Do not change `server/.env` or `MONGODB_URI`. In a PowerShell terminal opened in the `server` directory, check that the test variable is not already set, set it only for this terminal process, run the suite, then remove only the variable this command created:

```powershell
if (Test-Path Env:HARVESTIQ_TEST_MONGODB_URI) {
    throw 'HARVESTIQ_TEST_MONGODB_URI is already set. Do not overwrite it; inspect the existing test-only setting first.'
}

$env:HARVESTIQ_TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/harvestiq_test'
try {
    npm test
}
finally {
    Remove-Item Env:HARVESTIQ_TEST_MONGODB_URI -ErrorAction SilentlyContinue
}
```

`npm run test:isolated` is an equivalent command when you want the database isolation to be explicit in the command name.

For a repeat run, check for an existing variable first, do not replace it, set the test-only value for one process/session, and clear only the value created for that session. Do not put the test URI in the application's `.env` file.

## Test cases prepared

The suite prepares create → fetch → update → re-fetch checks for:

- Crops
- Harvest batches, linked to the crop created by the same test run
- Storage observations, linked to the run's batch
- Loss assessments, including checks that loss quantity and percentage recalculate
- Market-price records

Each successful create response adds its returned record ID to an in-memory cleanup ledger. In `finally`, the suite deletes only those individual IDs in reverse dependency order and verifies each ID returns 404. It never uses a broad query for cleanup. The test run identifier is unique, so test values do not collide with ordinary records in the isolated database.

## Safeguards and clear failure behavior

- Missing `HARVESTIQ_TEST_MONGODB_URI`: abort before app startup; no fallback.
- Invalid URI/protocol: abort before connection.
- Database name `harvestiq`: explicit refusal.
- Any database name other than `harvestiq_test`: refusal.
- Remote/Atlas host: refusal; this setup is scoped to local MongoDB.
- Existing Mongoose connection in the test process: refusal; run in a fresh process.
- Post-connect name mismatch: disconnect and abort before listening.
- Cleanup failure: report the exact test-created resource ID; do not broaden cleanup.

The application `connectDB()` creates missing collections after connecting. The isolated runner connects only after validating the test URI, so any collections created by CRUD in this test process belong to `harvestiq_test`. No production database is eligible for this runner.

## Verified execution

- Suite: `server/test/isolated-crud.test.js`
- Result: **11 passed, 0 failed**.
- Target: local `harvestiq_test`, supplied with the process-scoped `HARVESTIQ_TEST_MONGODB_URI`.
- Safety: the harness rejects any other database/host, does not fall back to `MONGODB_URI`, and only removes records whose IDs were returned from creates in this test run. The normal `harvestiq` database was not used or modified.

If a test fails before cleanup completes, inspect its output and test-only database before retrying; never broaden cleanup or redirect tests to the normal application database.
