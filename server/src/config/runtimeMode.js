'use strict';

const DATABASES_BY_MODE = Object.freeze({
  normal: 'harvestiq',
  demo: 'harvestiq_demo',
  test: 'harvestiq_test',
});

function parseLocalMongoUri(uri, expectedDatabase, label) {
  if (typeof uri !== 'string' || !uri.trim()) {
    throw new Error(`${label} is required; refusing to connect without an explicit database URI.`);
  }

  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error(`${label} is not a valid MongoDB URI.`);
  }
  if (parsed.protocol !== 'mongodb:') {
    throw new Error(`${label} must use a local mongodb:// URI.`);
  }
  const hosts = parsed.hostname.split(',').map((host) => host.trim().toLowerCase());
  if (!hosts.length || hosts.some((host) => !['localhost', '127.0.0.1', '::1', '[::1]'].includes(host))) {
    throw new Error(`${label} must point only to local MongoDB.`);
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  } catch {
    throw new Error(`${label} contains an invalid encoded database name.`);
  }
  if (databaseName !== expectedDatabase) {
    throw new Error(`${label} must target exactly ${expectedDatabase}; refusing to connect.`);
  }
  return { uri, databaseName };
}

function resolveRuntimeDatabase({ mode = 'normal', processUri, dotenvUri, testUri } = {}) {
  const expectedDatabase = DATABASES_BY_MODE[mode];
  if (!expectedDatabase) throw new Error(`Unsupported HARVESTIQ_RUNTIME_MODE: ${mode}`);

  if (mode === 'demo') {
    // Demo mode must never consume dotenvUri: only a process-scoped override is accepted.
    return { ...parseLocalMongoUri(processUri, expectedDatabase, 'Process MONGODB_URI'), mode };
  }
  if (mode === 'test') {
    // Test mode is intentionally independent of the normal application URI.
    return { ...parseLocalMongoUri(testUri, expectedDatabase, 'HARVESTIQ_TEST_MONGODB_URI'), mode };
  }
  return { ...parseLocalMongoUri(processUri || dotenvUri, expectedDatabase, 'MONGODB_URI'), mode };
}

module.exports = { DATABASES_BY_MODE, parseLocalMongoUri, resolveRuntimeDatabase };
