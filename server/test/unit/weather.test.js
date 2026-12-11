'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const { createWeatherService } = require('../../src/services/weather');
const { createWeatherRouter } = require('../../src/routes/weatherRoutes');
const { assistantWeatherContext } = require('../../src/services/aiContext');

const forecastPayload = {
  timezone: 'Asia/Kolkata',
  current: { time: '2026-12-11T10:00', temperature_2m: 26, relative_humidity_2m: 54, apparent_temperature: 27, precipitation: 0, rain: 0, weather_code: 1, wind_speed_10m: 8 },
  current_units: { temperature_2m: '°C', relative_humidity_2m: '%' },
  daily: { time: ['2026-12-11'], weather_code: [1], temperature_2m_max: [29], temperature_2m_min: [19], precipitation_probability_max: [20], precipitation_sum: [0.1], et0_fao_evapotranspiration: [4.2] },
  daily_units: { temperature_2m_max: '°C', precipitation_sum: 'mm' },
};
const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

test('weather service requests required Open-Meteo fields and normalizes a forecast', async () => {
  let requestedUrl;
  const service = createWeatherService({ fetchImpl: async (url) => { requestedUrl = new URL(url); return jsonResponse(forecastPayload); }, now: () => Date.parse('2026-12-11T04:30:00Z') });
  const forecast = await service.getForecast({ latitude: 17.385, longitude: 78.4867, location: { name: 'Hyderabad' } });
  assert.equal(requestedUrl.origin, 'https://api.open-meteo.com');
  assert.equal(requestedUrl.pathname, '/v1/forecast');
  assert.equal(requestedUrl.searchParams.get('timezone'), 'auto');
  assert.equal(requestedUrl.searchParams.get('forecast_days'), '7');
  assert.match(requestedUrl.searchParams.get('current'), /relative_humidity_2m/);
  assert.match(requestedUrl.searchParams.get('daily'), /et0_fao_evapotranspiration/);
  assert.equal(forecast.current.temperature_2m, 26);
  assert.equal(forecast.daily.et0_fao_evapotranspiration[0], 4.2);
  assert.equal(forecast.timezone, 'Asia/Kolkata');
});

test('geocoding search returns only valid coordinates and caches for its TTL', async () => {
  let calls = 0;
  const service = createWeatherService({ fetchImpl: async (url) => { calls += 1; assert.equal(new URL(url).pathname, '/v1/search'); return jsonResponse({ results: [{ id: 1, name: 'Hyderabad', admin1: 'Telangana', country: 'India', country_code: 'IN', latitude: 17.3, longitude: 78.4 }, { name: 'invalid', latitude: 999, longitude: 0 }] }); } });
  assert.equal((await service.searchLocations('Hyderabad')).length, 1);
  assert.equal((await service.searchLocations(' hyderabad ')).length, 1);
  assert.equal(calls, 1);
});

test('invalid coordinates are rejected before any upstream request', async () => {
  let calls = 0;
  const service = createWeatherService({ fetchImpl: async () => { calls += 1; return jsonResponse(forecastPayload); } });
  await assert.rejects(service.getForecast({ latitude: 91, longitude: 0 }), { statusCode: 400 });
  await assert.rejects(service.getForecast({ latitude: 0, longitude: 'NaN' }), { statusCode: 400 });
  assert.equal(calls, 0);
});

test('external HTTP failures and timeout are surfaced with safe errors', async () => {
  const failed = createWeatherService({ fetchImpl: async () => jsonResponse({ reason: 'upstream detail not for clients' }, 503) });
  await assert.rejects(failed.searchLocations('London'), (error) => error.statusCode === 502 && /HTTP 503/.test(error.message));
  const timedOut = createWeatherService({ fetchImpl: async () => { throw Object.assign(new Error('private detail'), { name: 'TimeoutError' }); } });
  await assert.rejects(timedOut.searchLocations('London'), (error) => error.statusCode === 504 && /timed out/.test(error.message) && !error.message.includes('private detail'));
});

test('forecast cache reuses response until expiration and exposes latest result to AI context', async () => {
  let now = 1_000; let calls = 0;
  const service = createWeatherService({ ttlMs: 600_000, now: () => now, fetchImpl: async () => { calls += 1; return jsonResponse(forecastPayload); } });
  const args = { latitude: 17.385, longitude: 78.4867, location: { name: 'Hyderabad' } };
  const first = await service.getForecast(args);
  assert.deepEqual(await service.getForecast(args), first);
  assert.equal(calls, 1);
  assert.equal(assistantWeatherContext(service.getLatestWeather()).type, 'external weather forecast, not a farm sensor reading');
  now += 600_001;
  assert.equal(service.getLatestWeather(), null);
  assert.equal(assistantWeatherContext(null).status, 'unavailable');
});

test('weather HTTP endpoints require authentication and validate location input', async (t) => {
  const priorSecret = process.env.JWT_SECRET;
  const secret = crypto.randomBytes(32).toString('hex'); process.env.JWT_SECRET = secret;
  const service = createWeatherService({ fetchImpl: async () => jsonResponse(forecastPayload) });
  const app = express(); app.use('/api', createWeatherRouter(service));
  app.use((error, _req, res, _next) => res.status(error.statusCode || (error.name === 'ZodError' ? 400 : 500)).json({ message: error.message }));
  const server = await new Promise((resolve) => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); if (priorSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = priorSecret; });
  const base = `http://127.0.0.1:${server.address().port}/api/weather/forecast`;
  assert.equal((await fetch(`${base}?latitude=0&longitude=0`)).status, 401);
  const token = jwt.sign({ sub: 'weather-test' }, secret, { issuer: 'harvestiq' });
  const headers = { authorization: `Bearer ${token}` };
  assert.equal((await fetch(`${base}?latitude=91&longitude=0`, { headers })).status, 400);
  assert.equal((await fetch(`http://127.0.0.1:${server.address().port}/api/weather/search?name=x`, { headers })).status, 400);
  const valid = await fetch(`${base}?latitude=17.385&longitude=78.4867&name=Hyderabad`, { headers });
  assert.equal(valid.status, 200);
  assert.equal((await valid.json()).source, 'Open-Meteo forecast');
});
