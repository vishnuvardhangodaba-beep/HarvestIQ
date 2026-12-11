import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChartSeries, latestFiniteReading } from '../src/utils/storageAnalytics.js';

test('chart series sorts valid timestamps and preserves invalid readings as gaps', () => {
  const points = buildChartSeries([
    { _id: 'late', observedAt: '2026-12-08T11:00:00Z', temperatureC: 'bad' },
    { _id: 'invalid-date', observedAt: 'not a date', temperatureC: 20 },
    { _id: 'early', observedAt: '2026-12-08T10:00:00Z', temperatureC: 21, source: 'simulated' },
  ], 'temperatureC');
  assert.equal(points.length, 2);
  assert.equal(points[0].id, 'early');
  assert.equal(points[0].value, 21);
  assert.equal(points[0].source, 'simulated');
  assert.equal(points[1].value, null);
});

test('latest reading ignores null and non-finite values', () => {
  const latest = latestFiniteReading([
    { observedAt: '2026-12-08T10:00:00Z', humidityPct: 60 },
    { observedAt: '2026-12-08T11:00:00Z', humidityPct: 'invalid' },
    { observedAt: '2026-12-08T12:00:00Z', humidityPct: null },
  ], 'humidityPct');
  assert.equal(latest.observedAt, '2026-12-08T10:00:00Z');
  assert.equal(latestFiniteReading([], 'temperatureC'), null);
});
