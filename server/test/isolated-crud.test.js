'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getTestDatabaseConfig } = require('../test-support/testDatabase');
const { startIsolatedTestApp } = require('../test-support/isolatedTestApp');

let testCookie = '';
function request(baseUrl, path, method = 'GET', body) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(testCookie ? { cookie: testCookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function createAndExercise(api, resource, payload, update, createdIds) {
  const createdResponse = await request(api, `/${resource}`, 'POST', payload);
  assert.equal(createdResponse.status, 201, `${resource}: create should return 201`);
  const created = await createdResponse.json();
  assert.ok(created._id, `${resource}: response must return the created ID`);
  createdIds.push({ resource, id: created._id });

  const fetchedResponse = await request(api, `/${resource}/${created._id}`);
  assert.equal(fetchedResponse.status, 200, `${resource}: read should return 200`);
  const fetched = await fetchedResponse.json();
  assert.equal(fetched._id, created._id);

  const updatedResponse = await request(api, `/${resource}/${created._id}`, 'PUT', update(fetched));
  assert.equal(updatedResponse.status, 200, `${resource}: update should return 200`);
  const updated = await updatedResponse.json();

  const rereadResponse = await request(api, `/${resource}/${created._id}`);
  assert.equal(rereadResponse.status, 200, `${resource}: updated read should return 200`);
  const reread = await rereadResponse.json();
  return { created, updated, reread };
}

test('CRUD round trips use only isolated harvestiq_test', async (t) => {
  // Fail closed before any server or database operation. Never read MONGODB_URI.
  const { databaseName } = getTestDatabaseConfig();
  assert.equal(databaseName, 'harvestiq_test');

  const runtime = await startIsolatedTestApp();
  testCookie = runtime.authCookie;
  assert.equal(runtime.databaseName, 'harvestiq_test');
  assert.equal(runtime.mongoose.connection.name, 'harvestiq_test');
  const run = `runtime-test-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const createdIds = [];
  const thresholdCropIds = [];
  let authUserId;
  const api = runtime.baseUrl;

  try {
    await t.test('authentication registration, login and protected routes', async () => {
      testCookie = '';
      const denied = await request(api, '/crops');
      assert.equal(denied.status, 401);
      const email = `${run}@example.invalid`;
      const registered = await request(api, '/auth/register', 'POST', { name: 'Integration User', email, password: 'correct-horse-battery' });
      assert.equal(registered.status, 201);
      const registerData = await registered.json();
      authUserId = registerData.user.id;
      assert.ok(!('password' in registerData.user));
      const cookieHeader = registered.headers.get('set-cookie');
      assert.match(cookieHeader, /HttpOnly/i);
      testCookie = cookieHeader.split(';')[0];
      const me = await request(api, '/auth/me');
      assert.equal(me.status, 200);
      const login = await request(api, '/auth/login', 'POST', { email, password: 'correct-horse-battery' });
      assert.equal(login.status, 200);
      testCookie = login.headers.get('set-cookie').split(';')[0];
      assert.equal((await request(api, '/auth/me')).status, 200);
      const logout = await request(api, '/auth/logout', 'POST', {});
      assert.equal(logout.status, 200);
      assert.match(logout.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/i);
      testCookie = '';
      assert.equal((await request(api, '/auth/me')).status, 401);
      testCookie = runtime.authCookie;
      const savedUser = await runtime.mongoose.model('User').findById(authUserId).select('+passwordHash');
      assert.ok(savedUser.passwordHash.startsWith('$2'));
    });
    await t.test('crops', async () => {
      const result = await createAndExercise(api, 'crops', { name: run, category: 'test' }, (x) => ({ ...x, category: 'test-updated' }), createdIds);
      assert.equal(result.reread.category, 'test-updated');
    });

    const cropId = createdIds.find((item) => item.resource === 'crops')?.id;
    assert.ok(cropId, 'test crop must exist before batch-dependent cases');

    await t.test('batches', async () => {
      const result = await createAndExercise(api, 'batches', { crop: cropId, variety: run, harvestedAt: '2026-01-01', quantity: 10, quantityUnit: 'kg' }, (x) => ({ ...x, quantity: 11 }), createdIds);
      assert.equal(result.reread.quantity, 11);
    });

    const batchId = createdIds.find((item) => item.resource === 'batches')?.id;
    assert.ok(batchId, 'test batch must exist before batch-dependent cases');

    await t.test('storage observations', async () => {
      const result = await createAndExercise(api, 'storage-observations', { batch: batchId, observedAt: '2026-01-02T10:00:00.000Z', temperatureC: 10, humidityPct: 80, notes: run, source: 'manual' }, (x) => ({ ...x, temperatureC: 11 }), createdIds);
      assert.equal(result.reread.temperatureC, 11);
    });

    await t.test('user thresholds and rule-based analytics', async () => {
      const response = await request(api, `/storage-thresholds/${cropId}`, 'PUT', { temperatureMaxC: 10, humidityMinPct: 20 });
      assert.equal(response.status, 200);
      thresholdCropIds.push(cropId);
      const configured = await response.json();
      assert.equal(configured.classification, 'user-configured');
      const analyticsResponse = await request(api, `/storage-analytics?batchId=${batchId}&range=all`);
      assert.equal(analyticsResponse.status, 200);
      const analytics = await analyticsResponse.json();
      assert.ok(analytics.alerts.some((alert) => alert.type === 'rule-based' && alert.field === 'temperatureC'));
    });

    await t.test('frontend observation submit persists, lists and refreshes chart series and warnings', async () => {
      const { submitStorageObservation } = await import('../../client/src/utils/storageObservationForm.js');
      const { buildChartSeries } = await import('../../client/src/utils/storageAnalytics.js');
      let savedPayload;
      let savedRecord;
      let analytics;
      let table;
      const result = await submitStorageObservation(
        { batch: batchId, observedAt: '2026-12-09T10:00:00.000Z', temperatureC: '25', humidityPct: '15', notes: run },
        async (payload) => {
          savedPayload = payload;
          const response = await request(api, '/storage-observations', 'POST', payload);
          const body = await response.json();
          if (!response.ok) throw { response: { status: response.status, data: body } };
          savedRecord = body;
          createdIds.push({ resource: 'storage-observations', id: body._id });
          return { data: body };
        },
        async () => {
          analytics = await (await request(api, `/storage-analytics?batchId=${batchId}&range=all`)).json();
          table = await (await request(api, '/storage-observations')).json();
        },
      );
      assert.equal(result.ok, true);
      assert.equal(savedPayload.temperatureC, 25);
      assert.equal(savedPayload.humidityPct, 15);
      assert.ok(savedRecord._id);
      assert.ok(table.some((item) => item._id === savedRecord._id), 'saved reading appears in observation list');
      assert.ok(buildChartSeries(analytics.readings, 'temperatureC').some((point) => point.id === savedRecord._id && point.value === 25));
      assert.ok(buildChartSeries(analytics.readings, 'humidityPct').some((point) => point.id === savedRecord._id && point.value === 15));
      assert.ok(analytics.alerts.some((alert) => alert.field === 'temperatureC' && alert.observedAt === savedRecord.observedAt));
      assert.ok(analytics.alerts.some((alert) => alert.field === 'humidityPct' && alert.observedAt === savedRecord.observedAt));
    });

    await t.test('database persistence failure becomes an API error response without inserting a record', async () => {
      const StorageObservation = runtime.mongoose.model('StorageObservation');
      const originalCreate = StorageObservation.create;
      StorageObservation.create = async () => { throw new Error('isolated simulated database failure'); };
      try {
        const response = await request(api, '/storage-observations', 'POST', { batch: batchId, observedAt: '2026-12-09T11:00:00.000Z', temperatureC: 18 });
        assert.equal(response.status, 500);
        assert.deepEqual(await response.json(), { message: 'Server error' });
      } finally { StorageObservation.create = originalCreate; }
    });

    await t.test('simulator cannot write outside harvestiq_demo', async () => {
      const beforeResponse = await request(api, '/storage-observations');
      const before = await beforeResponse.json();
      const response = await request(api, '/storage-simulator/start', 'POST', { batchId, intervalSeconds: 5, durationSeconds: 30, maxReadings: 1 });
      assert.equal(response.status, 403);
      const after = await (await request(api, '/storage-observations')).json();
      assert.equal(after.length, before.length);
    });

    await t.test('loss assessments', async () => {
      const result = await createAndExercise(api, 'loss-assessments', { batch: batchId, recordedAt: '2026-01-03', startingQuantity: 10, spoiledQuantity: 2, quantityUnit: 'kg', source: 'observed' }, (x) => ({ ...x, spoiledQuantity: 3 }), createdIds);
      assert.equal(result.reread.lossQuantity, 3);
      assert.equal(result.reread.lossPct, 30);

      const analyticsResponse = await request(api, '/loss-assessments/analytics');
      assert.equal(analyticsResponse.status, 200, 'named analytics route must be matched before the generic ID route');
      const analytics = await analyticsResponse.json();
      const cropTotals = analytics.cropBreakdown.find((item) => item.cropId === cropId);
      assert.ok(cropTotals, 'saved assessment should be grouped through its batch and crop references');
      assert.equal(cropTotals.harvestedQuantity, 10);
      assert.equal(cropTotals.spoiledQuantity, 3);
      assert.equal(cropTotals.weightedLossPercentage, 30);

      const deleted = await request(api, `/loss-assessments/${result.created._id}`, 'DELETE');
      assert.equal(deleted.status, 200, 'isolated test assessment should delete successfully');
      const refreshedAnalyticsResponse = await request(api, '/loss-assessments/analytics');
      assert.equal(refreshedAnalyticsResponse.status, 200);
      const refreshedAnalytics = await refreshedAnalyticsResponse.json();
      assert.equal(refreshedAnalytics.totalAssessments, analytics.totalAssessments - 1);
      assert.equal(refreshedAnalytics.cropBreakdown.some((item) => item.cropId === cropId), false);
    });

    await t.test('market prices', async () => {
      const result = await createAndExercise(api, 'price-records', { cropName: run, market: run, date: '2026-01-04', minPrice: 1, maxPrice: 3, modalPrice: 2, currency: 'TEST', unit: 'test-unit', source: 'isolated-test', sourceRecordId: run }, (x) => ({ ...x, modalPrice: 2.5 }), createdIds);
      assert.equal(result.reread.modalPrice, 2.5);
    });
  } finally {
    // Cleanup can target only IDs returned by successful creates in this run.
    // No collection/database-wide deletion is used.
    const cleanupFailures = [];
    for (const cropId of thresholdCropIds) {
      try {
        const response = await request(api, `/storage-thresholds/${cropId}`, 'DELETE');
        if (response.status !== 200) cleanupFailures.push(`storage-thresholds/${cropId}: HTTP ${response.status}`);
      } catch (error) {
        cleanupFailures.push(`storage-thresholds/${cropId}: ${error.message}`);
      }
    }
    for (const { resource, id } of [...createdIds].reverse()) {
      try {
        const response = await request(api, `/${resource}/${id}`, 'DELETE');
        if (response.status !== 200 && response.status !== 404) cleanupFailures.push(`${resource}/${id}: HTTP ${response.status}`);
        const verify = await request(api, `/${resource}/${id}`);
        if (verify.status !== 404) cleanupFailures.push(`${resource}/${id}: cleanup verification HTTP ${verify.status}`);
      } catch (error) {
        cleanupFailures.push(`${resource}/${id}: ${error.message}`);
      }
    }
    if (authUserId) await runtime.mongoose.model('User').deleteOne({ _id: authUserId });
    await runtime.close();
    testCookie = '';
    if (cleanupFailures.length) throw new Error(`Test-record cleanup verification failed: ${cleanupFailures.join('; ')}`);
  }
});
