# Isolated Test Database Plan

> Historical plan. The isolated test bootstrap and guarded CRUD suite have since been implemented and run successfully: 11/11 tests passed against local `harvestiq_test`. See [`isolated-test-database-setup.md`](isolated-test-database-setup.md) for the current instructions and result. The planning details below are retained as project history.

**Status:** Preparation only. No database, collection, environment setting, application code, or package was changed. No CRUD test was run.

## Existing database configuration findings

- `server/.env.example` documents `PORT` and `MONGODB_URI`. The local `server/.env` contains those keys only. Secret values are intentionally omitted here.
- The URI was inspected in memory without printing credentials. It targets local MongoDB at `127.0.0.1:27017`, database `harvestiq`; this is not an Atlas URI.
- The Windows MongoDB service is running. Prior runtime checks connected to `harvestiq` and found the expected six collections. This plan does not query or alter their records.
- `server/src/config/db.js` reads only `process.env.MONGODB_URI`. After connecting, it creates any missing model collections. Therefore pointing the ordinary server process at the current configuration is unsafe for CRUD test fixtures, and starting a test server with an absent database could still create collections.
- There is no `TEST_MONGODB_URI` or other test database variable configured. No separate test database has been verified or created.

## Existing test tooling

- `server/package.json` has `npm test` set to a placeholder that exits with an error. No application test files or test runner configuration were found.
- No installed Supertest/Jest/Vitest/Pytest executable was found in the existing project dependencies.
- The installed Node.js runtime provides the built-in `node:test` runner, which could support later tests without installing a package. API-level HTTP integration coverage would require either built-in `fetch` plus a test server or a test dependency approved separately.
- This audit did not install packages or execute tests.

## Proposed isolated database configuration

Use the local MongoDB service and a database named exactly `harvestiq_test`, with an isolated test-only connection setting. Proposed variable:

```text
HARVESTIQ_TEST_MONGODB_URI=mongodb://127.0.0.1:27017/harvestiq_test
```

This is a proposed local URI, not a configured value. The existing `MONGODB_URI` must remain unchanged. A future test bootstrap must read only `HARVESTIQ_TEST_MONGODB_URI`; it must never fall back to `MONGODB_URI`, `server/.env`, or any application connection setting. If the test variable is missing, malformed, remote unexpectedly, or names any database other than `harvestiq_test`, abort before connecting or starting the app.

For future test runs, pass the test-only variable in the test process/session rather than modifying the existing `server/.env`. If a separate test environment file is later approved, it must remain ignored by Git, must not contain shared credentials, and must be selected explicitly by the test command. No environment file or variable was created in this preparation task.

## Test strategy

Run future HTTP tests against an Express app instance configured with the isolated test URI, on a test-only port or ephemeral port. Use a unique run marker such as `runtime-test-<UUID>` in every created record. Use the following dependency order:

1. **Crops:** create a uniquely named crop, fetch it by ID, update a harmless field, re-fetch and assert the change, then delete only that created ID and assert it returns 404.
2. **Batches:** reference the crop created during this run; create, fetch, update, re-fetch, then delete only the batch ID created during this run.
3. **Storage observations:** reference the run's batch; create a manual observation, fetch, update, re-fetch, delete the created observation, and confirm 404.
4. **Loss assessments:** reference the run's batch; create an observed assessment, assert calculated `lossQuantity` and `lossPct`, update quantities, assert recalculation, delete the created assessment, and confirm 404.
5. **Market-price records:** create a unique record using a run-specific source ID or unique crop/market/date key, fetch, update, re-fetch, delete the created ID, and confirm 404.

Also assert invalid payloads return HTTP 400 and that no fixture appears outside the test database. Do not use the current production database for any fixture, even if the test is expected to clean up.

## Database safety checks

Before every test run, the test bootstrap should:

- Require `HARVESTIQ_TEST_MONGODB_URI`; fail closed if absent.
- Parse the URI and require database path exactly `harvestiq_test`.
- Reject the configured application database name `harvestiq`, and reject missing database names or unexpected hosts.
- Print only a sanitized host/database confirmation, never username, password, or full URI.
- Connect to the test URI directly and verify `connection.name === 'harvestiq_test'` before listening or issuing requests.
- Use a unique run marker and retain IDs returned by successful creates. Cleanup must issue individual deletes only for those IDs created by the current run, verify they are absent, and never call `dropDatabase`, `dropCollection`, bulk deletion, or a query-wide delete.
- Abort cleanup if an ID is not in the current run's in-memory creation ledger. Do not clean up by broad marker query alone.
- Disconnect in a `finally` block and report test-created records that could not be safely cleaned up.

The existing `connectDB()` currently uses `MONGODB_URI` and creates missing collections. A later implementation must provide a test-specific entry point/configuration or safely refactor connection injection; do not repoint the existing development server. This report does not implement that change.

## Remaining blockers

1. No isolated `harvestiq_test` database connection is currently configured or verified.
2. No test runner or application test suite is configured. Node's built-in runner is available, but no tests are authored.
3. The current server bootstrap reads the ordinary `MONGODB_URI` and can create missing collections after connecting; it is not safe to use for test fixtures as-is.
4. CRUD persistence tests need a test-only server/bootstrap that proves the selected database before any write.

## Approval gate

After approval, the next safe implementation step is to add a test-only bootstrap that requires and validates `HARVESTIQ_TEST_MONGODB_URI`, followed by a no-write connection/name check. Only after that check succeeds should the five CRUD round trips run. Do not create the test database or execute CRUD tests as part of this planning task.
