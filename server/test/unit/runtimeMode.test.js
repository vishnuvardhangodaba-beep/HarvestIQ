'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveRuntimeDatabase } = require('../../src/config/runtimeMode');

test('normal mode accepts only local harvestiq and retains dotenv fallback', () => {
  const config = resolveRuntimeDatabase({ mode: 'normal', dotenvUri: 'mongodb://127.0.0.1:27017/harvestiq' });
  assert.equal(config.databaseName, 'harvestiq');
  assert.throws(() => resolveRuntimeDatabase({ mode: 'normal', dotenvUri: 'mongodb://127.0.0.1:27017/harvestiq_demo' }), /exactly harvestiq/);
});

test('demo mode requires an explicit process URI and ignores dotenv fallback', () => {
  assert.throws(() => resolveRuntimeDatabase({ mode: 'demo', dotenvUri: 'mongodb://127.0.0.1:27017/harvestiq' }), /Process MONGODB_URI is required/);
  const config = resolveRuntimeDatabase({ mode: 'demo', processUri: 'mongodb://localhost:27017/harvestiq_demo', dotenvUri: 'mongodb://127.0.0.1:27017/harvestiq' });
  assert.equal(config.databaseName, 'harvestiq_demo');
  assert.throws(() => resolveRuntimeDatabase({ mode: 'demo', processUri: 'mongodb://127.0.0.1:27017/harvestiq' }), /exactly harvestiq_demo/);
});

test('test mode requires only the test URI and exact local test database', () => {
  assert.throws(() => resolveRuntimeDatabase({ mode: 'test', processUri: 'mongodb://127.0.0.1:27017/harvestiq' }), /HARVESTIQ_TEST_MONGODB_URI is required/);
  const config = resolveRuntimeDatabase({ mode: 'test', testUri: 'mongodb://127.0.0.1:27017/harvestiq_test', dotenvUri: 'mongodb://127.0.0.1:27017/harvestiq' });
  assert.equal(config.databaseName, 'harvestiq_test');
  assert.throws(() => resolveRuntimeDatabase({ mode: 'test', testUri: 'mongodb://127.0.0.1:27017/harvestiq' }), /exactly harvestiq_test/);
});

test('all modes reject remote hosts, unsupported protocols, and missing target names', () => {
  assert.throws(() => resolveRuntimeDatabase({ mode: 'demo', processUri: 'mongodb+srv://cluster.example/harvestiq_demo' }), /local mongodb/);
  assert.throws(() => resolveRuntimeDatabase({ mode: 'normal', processUri: 'mongodb://db.example/harvestiq' }), /local MongoDB/);
  assert.throws(() => resolveRuntimeDatabase({ mode: 'normal', processUri: 'mongodb://127.0.0.1:27017/' }), /exactly harvestiq/);
  assert.throws(() => resolveRuntimeDatabase({ mode: 'unknown' }), /Unsupported/);
});
