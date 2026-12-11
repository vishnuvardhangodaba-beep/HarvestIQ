'use strict';

const TEST_DATABASE_NAME = 'harvestiq_test';
const TEST_URI_ENV = 'HARVESTIQ_TEST_MONGODB_URI';

function getTestDatabaseConfig(env = process.env) {
  const uri = env[TEST_URI_ENV];
  if (!uri || typeof uri !== 'string' || !uri.trim()) {
    throw new Error(`${TEST_URI_ENV} is required. The isolated test runner will not use MONGODB_URI as a fallback.`);
  }

  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error(`${TEST_URI_ENV} is not a valid MongoDB URI.`);
  }

  if (!['mongodb:', 'mongodb+srv:'].includes(parsed.protocol)) {
    throw new Error(`${TEST_URI_ENV} must use mongodb:// or mongodb+srv://.`);
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  } catch {
    throw new Error(`${TEST_URI_ENV} contains an invalid encoded database name.`);
  }

  if (databaseName === 'harvestiq') {
    throw new Error('Refusing to connect: the isolated test database must never target harvestiq.');
  }
  if (databaseName !== TEST_DATABASE_NAME) {
    throw new Error(`${TEST_URI_ENV} must name exactly "${TEST_DATABASE_NAME}".`);
  }

  // This project plan is for local MongoDB only. Reject remote hosts to prevent
  // accidental writes to an Atlas or other shared deployment.
  const hosts = parsed.hostname.split(',').map((host) => host.trim().toLowerCase());
  const localHosts = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
  if (!hosts.length || hosts.some((host) => !localHosts.has(host))) {
    throw new Error(`${TEST_URI_ENV} must point only to local MongoDB (localhost or 127.0.0.1).`);
  }

  return { uri, databaseName };
}

async function connectTestDatabase() {
  const config = getTestDatabaseConfig();
  const { mongoose } = require('../src/config/db');

  if (mongoose.connection.readyState !== 0) {
    throw new Error('Refusing to reuse an existing Mongoose connection. Start tests in a fresh process.');
  }

  await mongoose.connect(config.uri, { serverSelectionTimeoutMS: 5000 });
  if (mongoose.connection.name !== TEST_DATABASE_NAME) {
    await mongoose.disconnect();
    throw new Error('Connected database name did not match harvestiq_test; connection was closed.');
  }

  return { mongoose, databaseName: TEST_DATABASE_NAME };
}

module.exports = { TEST_DATABASE_NAME, TEST_URI_ENV, getTestDatabaseConfig, connectTestDatabase };
