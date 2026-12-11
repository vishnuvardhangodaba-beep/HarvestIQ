'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateThresholdAlerts } = require('../../src/services/storageIntelligence');

test('no threshold configuration produces no alerts', () => {
  assert.deepEqual(evaluateThresholdAlerts([{ temperatureC: 99 }], null), []);
});

test('user-configured bounds generate explicit rule alerts for valid out-of-range readings', () => {
  const alerts = evaluateThresholdAlerts([
    { _id: 'a', observedAt: '2026-12-08T10:00:00Z', temperatureC: 31, humidityPct: 50, source: 'simulated' },
    { _id: 'b', observedAt: '2026-12-08T10:01:00Z', temperatureC: 20, humidityPct: 30, source: 'manual' },
  ], { temperatureMinC: 10, temperatureMaxC: 30, humidityMinPct: 40, humidityMaxPct: 80 });
  assert.equal(alerts.length, 2);
  assert.equal(alerts[0].type, 'rule-based');
  assert.equal(alerts[0].source, 'simulated');
  assert.match(alerts[0].message, /user-configured range/);
  assert.equal(alerts[1].field, 'humidityPct');
  assert.equal(alerts[1].direction, 'below');
});

test('missing, nonnumeric, and invalid-date values are ignored', () => {
  const alerts = evaluateThresholdAlerts([
    { observedAt: 'not a date', temperatureC: 100 },
    { observedAt: '2026-12-08T10:00:00Z', temperatureC: 'invalid', humidityPct: null },
  ], { temperatureMaxC: 25, humidityMaxPct: 90 });
  assert.deepEqual(alerts, []);
});
