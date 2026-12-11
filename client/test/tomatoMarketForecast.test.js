import test from 'node:test';
import assert from 'node:assert/strict';
import { buildForecastChartData } from '../src/utils/marketForecast.js';

test('market chart keeps observed and forecast values in separate series', () => {
  const result = buildForecastChartData({
    historical: [{ date: '2026-12-07', price: 1500 }],
    forecast: [{ date: '2026-12-11', price: 1500 }],
  });
  assert.deepEqual(result, [
    { date: '2026-12-07', historicalPrice: 1500, forecastPrice: null },
    { date: '2026-12-08', historicalPrice: null, forecastPrice: null },
    { date: '2026-12-09', historicalPrice: null, forecastPrice: null },
    { date: '2026-12-10', historicalPrice: null, forecastPrice: null },
    { date: '2026-12-11', historicalPrice: null, forecastPrice: 1500 },
  ]);
});

test('market chart handles unavailable or incomplete API data without fake points', () => {
  assert.deepEqual(buildForecastChartData(null), []);
  assert.deepEqual(buildForecastChartData({ historical: [], forecast: [] }), []);
  assert.deepEqual(buildForecastChartData({ historical: [{ date: '2026-12-07', price: 1500 }] }), []);
});
