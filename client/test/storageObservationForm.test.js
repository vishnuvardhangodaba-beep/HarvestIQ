import test from 'node:test';
import assert from 'node:assert/strict';
import { getMissingStorageObservationFields, resetStorageObservationForm, submitStorageObservation } from '../src/utils/storageObservationForm.js';

test('Add observation reset clears a populated form and confirms readiness; also responds when already empty', () => {
  let edit = 'old-reading'; let form = { batch: 'old-batch', observedAt: '2026-01-01T10:00', temperatureC: '18' };
  let notice = ''; let error = 'old error';
  const reset = () => resetStorageObservationForm({ setEdit: (value) => { edit = value; }, setForm: (value) => { form = value; }, setNotice: (value) => { notice = value; }, setError: (value) => { error = value; } });
  reset();
  assert.equal(edit, null); assert.deepEqual(form, {}); assert.match(notice, /form ready/i); assert.equal(error, '');
  notice = ''; reset();
  assert.deepEqual(form, {}); assert.match(notice, /form ready/i);
});

test('empty observation submission lists required fields and never calls the API', async () => {
  let apiCalls = 0;
  const result = await submitStorageObservation({}, async () => { apiCalls += 1; });
  assert.deepEqual(result, { ok: false, missing: ['Harvest batch', 'Observation date and time'] });
  assert.equal(apiCalls, 0);
  assert.deepEqual(getMissingStorageObservationFields({ batch: 'batch-id' }), ['Observation date and time']);
});

test('valid observation saves normalized values and refreshes storage analytics', async () => {
  let savedPayload;
  let refreshed = false;
  const result = await submitStorageObservation({
    batch: 'batch-id', observedAt: '2026-12-09T10:00', temperatureC: '5.5', humidityPct: '', source: '', notes: 'cool room',
  }, async (payload) => { savedPayload = payload; return { data: { _id: 'new-reading' } }; }, async () => { refreshed = true; });
  assert.equal(result.ok, true);
  assert.equal(savedPayload.temperatureC, 5.5);
  assert.equal('humidityPct' in savedPayload, false);
  assert.equal('source' in savedPayload, false);
  assert.equal(refreshed, true);
});

test('API failure is returned as a visible, specific error and does not refresh charts', async () => {
  let refreshed = false;
  const result = await submitStorageObservation({ batch: 'batch-id', observedAt: '2026-12-09T10:00' }, async () => {
    throw { response: { data: { message: 'Database unavailable.' } } };
  }, async () => { refreshed = true; });
  assert.deepEqual(result, { ok: false, error: 'Database unavailable.' });
  assert.equal(refreshed, false);
});

test('generic Express 500 is translated to a useful database/API failure message', async () => {
  const result = await submitStorageObservation({ batch: 'batch-id', observedAt: '2026-12-09T10:00' }, async () => {
    throw { response: { status: 500, data: { message: 'Server error' } } };
  });
  assert.deepEqual(result, { ok: false, error: 'The observation could not be saved because the API or database request failed. Check service status and retry.' });
});
