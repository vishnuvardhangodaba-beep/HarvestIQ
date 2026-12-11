import test from 'node:test';
import assert from 'node:assert/strict';
import { formatWeatherValue, validateLocationQuery, weatherDays, weatherDescription, weatherViewState } from '../src/utils/weather.js';

test('weather display maps supported WMO conditions and missing values safely', () => {
  assert.equal(weatherDescription(61), 'Rain');
  assert.equal(weatherDescription(95), 'Thunderstorm');
  assert.equal(weatherDescription(null), 'Conditions unavailable');
  assert.equal(formatWeatherValue(23.456, 1), '23.5');
  assert.equal(formatWeatherValue(null), '—');
});

test('weather forecast rows map daily API values without inventing missing fields', () => {
  const days = weatherDays({ time: ['2026-12-11'], temperature_2m_max: [30], temperature_2m_min: [20], precipitation_probability_max: [40] });
  assert.deepEqual(days[0], { date: '2026-12-11', weatherCode: null, min: 20, max: 30, rainProbability: 40, precipitation: null, et0: null });
  assert.deepEqual(weatherDays(null), []);
});

test('weather component state covers loading, failure, empty and populated responses', () => {
  assert.equal(weatherViewState({ loading: true, error: '', weather: null }), 'loading');
  assert.equal(weatherViewState({ loading: false, error: 'upstream failure', weather: null }), 'error');
  assert.equal(weatherViewState({ loading: false, error: '', weather: null }), 'empty');
  assert.equal(weatherViewState({ loading: false, error: '', weather: { current: {} } }), 'ready');
});

test('location search rejects blank and one-character requests before API use', () => {
  assert.match(validateLocationQuery(' '), /at least two/);
  assert.match(validateLocationQuery('x'), /at least two/);
  assert.equal(validateLocationQuery('Hyderabad'), '');
});
