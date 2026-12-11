'use strict';

const { randomUUID } = require('node:crypto');

const LIMITS = Object.freeze({ minIntervalSeconds: 5, maxIntervalSeconds: 60, minDurationSeconds: 30, maxDurationSeconds: 600, maxReadings: 60 });

function createStorageSimulator({ mongoose, Batch, StorageObservation, enabled = false, runtimeMode = 'normal', now = () => new Date(), setIntervalFn = setInterval, clearIntervalFn = clearInterval, setTimeoutFn = setTimeout, clearTimeoutFn = clearTimeout }) {
  let activeRun = null;

  function assertDemoTarget() {
    if (!enabled) throw Object.assign(new Error('Storage simulator is disabled. Enable it explicitly in the demo process.'), { statusCode: 403 });
    if (runtimeMode !== 'demo' || mongoose.connection?.name !== 'harvestiq_demo') {
      throw Object.assign(new Error('Simulator writes are permitted only in demo mode connected to harvestiq_demo.'), { statusCode: 403 });
    }
  }

  function snapshot() {
    const available = enabled && runtimeMode === 'demo' && mongoose.connection?.name === 'harvestiq_demo';
    if (!activeRun) return { active: false, status: 'stopped', enabled, available };
    return { active: true, status: activeRun.status, enabled, available, runId: activeRun.runId, batchId: String(activeRun.batchId), generatedCount: activeRun.generatedCount, maxReadings: activeRun.maxReadings, startedAt: activeRun.startedAt.toISOString() };
  }

  async function writeReading(run) {
    if (activeRun !== run || run.status !== 'running' || run.writeInProgress) return;
    assertDemoTarget();
    run.writeInProgress = true;
    const sequence = run.generatedCount;
    const phase = sequence + run.seed;
    const temperature = Math.max(-30, Math.min(70, run.baseTemperatureC + Math.sin(phase * 0.71) * run.temperatureVariationC));
    const humidity = run.baseHumidityPct + Math.cos(phase * 0.53) * run.humidityVariationPct;
    try {
      await StorageObservation.create({
        batch: run.batchId,
        observedAt: now(),
        temperatureC: Number(temperature.toFixed(2)),
        humidityPct: Number(Math.max(0, Math.min(100, humidity)).toFixed(2)),
        source: 'simulated',
        simulationRunId: run.runId,
        simulationSequence: sequence,
        simulationProfile: 'illustrative-deterministic-v1',
        notes: 'SIMULATED — illustrative development reading; not a physical sensor measurement or crop recommendation.',
      });
      run.generatedCount += 1;
    } finally {
      run.writeInProgress = false;
    }
    if (activeRun === run && run.generatedCount >= run.maxReadings) stop(run.runId);
  }

  function scheduleReading(run) {
    if (run.pendingWrite) return;
    const task = writeReading(run);
    run.pendingWrite = task;
    task.catch(() => stop(run.runId)).finally(() => { if (run.pendingWrite === task) run.pendingWrite = null; });
  }

  function stop(runId) {
    if (!activeRun) return snapshot();
    if (runId && runId !== activeRun.runId) throw Object.assign(new Error('Simulation run not found.'), { statusCode: 404 });
    const run = activeRun;
    activeRun = null;
    run.status = 'stopped';
    if (run.timer) clearIntervalFn(run.timer);
    if (run.durationTimer) clearTimeoutFn(run.durationTimer);
    return { active: false, status: 'stopped', runId: run.runId, batchId: String(run.batchId), generatedCount: run.generatedCount, maxReadings: run.maxReadings, startedAt: run.startedAt.toISOString() };
  }

  async function start(input) {
    assertDemoTarget();
    if (activeRun) throw Object.assign(new Error('A storage simulation is already active.'), { statusCode: 409 });
    if (typeof input.batchId !== 'string' || !/^[a-f\d]{24}$/i.test(input.batchId)) throw Object.assign(new Error('A valid existing batch ID is required.'), { statusCode: 400 });
    const intervalSeconds = input.intervalSeconds ?? 10;
    const durationSeconds = input.durationSeconds ?? 120;
    const maxReadings = input.maxReadings ?? 12;
    const parameters = [input.baseTemperatureC ?? 22, input.baseHumidityPct ?? 65, input.temperatureVariationC ?? 1.5, input.humidityVariationPct ?? 5];
    if (!Number.isInteger(intervalSeconds) || intervalSeconds < LIMITS.minIntervalSeconds || intervalSeconds > LIMITS.maxIntervalSeconds) throw Object.assign(new Error(`Interval must be ${LIMITS.minIntervalSeconds}–${LIMITS.maxIntervalSeconds} seconds.`), { statusCode: 400 });
    if (!Number.isInteger(durationSeconds) || durationSeconds < LIMITS.minDurationSeconds || durationSeconds > LIMITS.maxDurationSeconds) throw Object.assign(new Error(`Duration must be ${LIMITS.minDurationSeconds}–${LIMITS.maxDurationSeconds} seconds.`), { statusCode: 400 });
    if (!Number.isInteger(maxReadings) || maxReadings < 1 || maxReadings > LIMITS.maxReadings) throw Object.assign(new Error(`Maximum readings must be 1–${LIMITS.maxReadings}.`), { statusCode: 400 });
    if (!Number.isInteger(input.seed ?? 7) || (input.seed ?? 7) < 0 || (input.seed ?? 7) > 2147483647) throw Object.assign(new Error('Simulation seed must be a nonnegative 32-bit integer.'), { statusCode: 400 });
    if (!Number.isFinite(parameters[0]) || parameters[0] < -30 || parameters[0] > 70 || !Number.isFinite(parameters[1]) || parameters[1] < 0 || parameters[1] > 100 || !Number.isFinite(parameters[2]) || parameters[2] < 0 || parameters[2] > 5 || !Number.isFinite(parameters[3]) || parameters[3] < 0 || parameters[3] > 20) throw Object.assign(new Error('Simulation profile values are outside supported physical input bounds.'), { statusCode: 400 });

    const reservation = { runId: randomUUID(), batchId: input.batchId, status: 'starting', generatedCount: 0, maxReadings, startedAt: now(), timer: null, writeInProgress: false, intervalSeconds, baseTemperatureC: parameters[0], baseHumidityPct: parameters[1], temperatureVariationC: parameters[2], humidityVariationPct: parameters[3], seed: Number(input.seed ?? 7) };
    activeRun = reservation; // Reserve synchronously to prevent concurrent starts racing the batch lookup.
    try {
      const batch = await Batch.findById(input.batchId).select('_id').lean();
      if (!batch) throw Object.assign(new Error('Selected batch was not found in harvestiq_demo.'), { statusCode: 404 });
      assertDemoTarget();
      reservation.status = 'running';
      await writeReading(reservation);
      if (activeRun === reservation && reservation.generatedCount < maxReadings) {
        reservation.timer = setIntervalFn(() => scheduleReading(reservation), intervalSeconds * 1000);
        reservation.timer.unref?.();
        reservation.durationTimer = setTimeoutFn(() => stop(reservation.runId), durationSeconds * 1000);
        reservation.durationTimer.unref?.();
      }
      return snapshot();
    } catch (error) {
      if (activeRun === reservation) activeRun = null;
      throw error;
    }
  }

  async function stopActiveSimulation() {
    if (!activeRun) return snapshot();
    const run = activeRun;
    const stopped = stop(run.runId);
    if (run.pendingWrite) await run.pendingWrite.catch(() => {});
    return { ...stopped, generatedCount: run.generatedCount };
  }

  return { start, stop, status: snapshot, stopActiveSimulation, assertDemoTarget, limits: LIMITS };
}

module.exports = { createStorageSimulator, LIMITS };
