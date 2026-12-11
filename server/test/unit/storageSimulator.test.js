'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createStorageSimulator, LIMITS } = require('../../src/services/storageSimulator');

function makeSimulator({ enabled = true, mode = 'demo', databaseName = 'harvestiq_demo', batchExists = true, rows = [] } = {}) {
  let intervalCallback;
  const cleared = [];
  const mongoose = { connection: { name: databaseName } };
  const Batch = { findById: () => ({ select: () => ({ lean: async () => batchExists ? { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa' } : null }) }) };
  const StorageObservation = { create: async (record) => { rows.push({ ...record, _id: `row-${rows.length}` }); } };
  const simulator = createStorageSimulator({
    mongoose, Batch, StorageObservation, enabled, runtimeMode: mode,
    now: () => new Date('2026-12-08T10:00:00.000Z'),
    setIntervalFn: (callback) => { intervalCallback = callback; return { unref() {} }; },
    clearIntervalFn: (timer) => cleared.push(timer),
    setTimeoutFn: (callback) => { return { callback, unref() {} }; },
    clearTimeoutFn: (timer) => cleared.push(timer),
  });
  return { simulator, rows, get intervalCallback() { return intervalCallback; }, cleared };
}

const validInput = { batchId: 'aaaaaaaaaaaaaaaaaaaaaaaa', intervalSeconds: 5, durationSeconds: 30, maxReadings: 3, seed: 5 };

test('simulator fails closed unless explicitly enabled in demo mode on harvestiq_demo', async () => {
  await assert.rejects(makeSimulator({ enabled: false }).simulator.start(validInput), /disabled/);
  await assert.rejects(makeSimulator({ mode: 'normal' }).simulator.start(validInput), /only in demo mode/);
  await assert.rejects(makeSimulator({ databaseName: 'harvestiq' }).simulator.start(validInput), /only in demo mode/);
});

test('start verifies the selected batch and writes labeled simulated provenance', async () => {
  const fixture = makeSimulator();
  const status = await fixture.simulator.start(validInput);
  assert.equal(status.active, true);
  assert.equal(fixture.rows.length, 1);
  assert.equal(fixture.rows[0].batch, validInput.batchId);
  assert.equal(fixture.rows[0].source, 'simulated');
  assert.equal(fixture.rows[0].simulationRunId, status.runId);
  assert.equal(fixture.rows[0].simulationSequence, 0);
  assert.match(fixture.rows[0].notes, /SIMULATED/);
  assert.ok(fixture.rows[0].temperatureC >= -30 && fixture.rows[0].temperatureC <= 70);
  assert.ok(fixture.rows[0].humidityPct >= 0 && fixture.rows[0].humidityPct <= 100);
});

test('invalid batch, duplicate run, run ID and request bounds are rejected', async () => {
  await assert.rejects(makeSimulator().simulator.start({ ...validInput, batchId: 'not-an-object-id' }), /valid existing batch ID/);
  await assert.rejects(makeSimulator({ batchExists: false }).simulator.start(validInput), /batch was not found/);
  const fixture = makeSimulator();
  const status = await fixture.simulator.start(validInput);
  await assert.rejects(fixture.simulator.start(validInput), /already active/);
  assert.throws(() => fixture.simulator.stop('not-the-run'), /not found/);
  assert.equal(fixture.simulator.stop(status.runId).status, 'stopped');
  await assert.rejects(makeSimulator().simulator.start({ ...validInput, maxReadings: LIMITS.maxReadings + 1 }), /Maximum readings must be/);
  await assert.rejects(makeSimulator().simulator.start({ ...validInput, intervalSeconds: 1 }), /Interval must be/);
  await assert.rejects(makeSimulator().simulator.start({ ...validInput, durationSeconds: 601 }), /Duration must be/);
  await assert.rejects(makeSimulator().simulator.start({ ...validInput, maxReadings: 61 }), /Maximum readings must be/);
});

test('overlapping timer ticks do not duplicate a sequence; stop prevents further writes', async () => {
  const fixture = makeSimulator();
  const run = await fixture.simulator.start(validInput);
  fixture.intervalCallback();
  fixture.intervalCallback();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(fixture.rows.length, 2);
  assert.equal(fixture.rows[1].simulationSequence, 1);
  fixture.simulator.stop(run.runId);
  fixture.intervalCallback();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(fixture.rows.length, 2);
  assert.equal(fixture.simulator.status().active, false);
});

test('reading cap stops the run exactly at the configured maximum and shutdown waits for active work', async () => {
  const fixture = makeSimulator();
  const run = await fixture.simulator.start({ ...validInput, maxReadings: 2 });
  fixture.intervalCallback();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(fixture.rows.length, 2);
  assert.equal(fixture.simulator.status().active, false);

  const shutdownFixture = makeSimulator();
  const shutdownRun = await shutdownFixture.simulator.start(validInput);
  const stopped = await shutdownFixture.simulator.stopActiveSimulation();
  assert.equal(stopped.runId, shutdownRun.runId);
  assert.equal(stopped.active, false);
  assert.equal(shutdownFixture.simulator.status().active, false);
});
