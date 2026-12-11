'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const express = require('express');
const jwt = require('jsonwebtoken');

test('AI chat endpoint requires HarvestIQ authentication and validates questions', async (t) => {
  const priorSecret = process.env.JWT_SECRET;
  const secret = crypto.randomBytes(32).toString('hex');
  process.env.JWT_SECRET = secret;
  const app = express();
  app.use(express.json());
  app.use('/api', require('../../src/routes/aiRoutes'));
  app.use((error, _req, res, _next) => res.status(error.statusCode || (error.name === 'ZodError' ? 400 : 500)).json({ message: error.message }));
  const server = await new Promise((resolve) => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (priorSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = priorSecret;
  });
  const base = `http://127.0.0.1:${server.address().port}/api/ai/chat`;
  const anonymous = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: 'How can I reduce losses?' }) });
  assert.equal(anonymous.status, 401);
  const token = jwt.sign({ sub: 'ai-test' }, secret, { issuer: 'harvestiq' });
  const invalid = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ question: ' ' }) });
  assert.equal(invalid.status, 400);
});

test('AI chat proxy forwards conversation history and database context to FastAPI', async (t) => {
  const priorSecret = process.env.JWT_SECRET;
  const secret = crypto.randomBytes(32).toString('hex');
  process.env.JWT_SECRET = secret;
  const forwarded = [];
  const context = { recordCounts: { storageObservations: 1 }, storageObservations: [{ temperatureC: 13, humidityPct: 88 }], weatherForecast: { status: 'available', type: 'external weather forecast, not a farm sensor reading', location: { name: 'Hyderabad' }, sevenDayForecast: { time: ['2026-12-11'] } }, operationalDataAvailability: { soilMoistureReadings: false, externalWeatherForecast: true } };
  const evidence = { recordCounts: context.recordCounts, tomatoForecastStatus: 'unavailable', operationalDataAvailability: context.operationalDataAvailability };
  const app = express();
  app.use(express.json());
  const aiRouter = require('../../src/routes/aiRoutes').createAiRouter({
    serviceUrl: 'http://127.0.0.1:8000/',
    timeoutMs: 135000,
    contextLoader: async (options) => {
      assert.equal(options.mlServiceUrl, 'http://127.0.0.1:8000');
      assert.equal(options.timeoutMs, 5000);
      return { context, evidence };
    },
    fetchImpl: async (url, options) => {
      forwarded.push({ url, options });
      return new Response(JSON.stringify({ provider: 'ollama', model: 'qwen2.5:3b', answer: 'The saved observation is 13°C and 88% humidity.' }), { status: 200, headers: { 'content-type': 'application/json' } });
    },
  });
  app.use('/api', aiRouter);
  app.use((error, _req, res, _next) => res.status(error.statusCode || (error.name === 'ZodError' ? 400 : 500)).json({ message: error.message }));
  const server = await new Promise((resolve) => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (priorSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = priorSecret;
  });
  const token = jwt.sign({ sub: 'ai-proxy-test' }, secret, { issuer: 'harvestiq' });
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/ai/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ question: 'Are my conditions suitable?', history: [{ role: 'user', content: 'What was the last reading?' }, { role: 'assistant', content: 'The last saved reading was 13°C and 88%.' }] }),
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.provider, 'ollama');
  assert.equal(body.model, 'qwen2.5:3b');
  assert.equal(body.evidence.tomatoForecastStatus, 'unavailable');
  assert.equal(forwarded.length, 1);
  assert.equal(forwarded[0].url, 'http://127.0.0.1:8000/chat');
  assert.equal(forwarded[0].options.signal.aborted, false);
  const payload = JSON.parse(forwarded[0].options.body);
  assert.equal(payload.question, 'Are my conditions suitable?');
  assert.equal(payload.history.length, 2);
  assert.equal(payload.history[1].role, 'assistant');
  assert.equal(payload.context.weatherForecast.type, 'external weather forecast, not a farm sensor reading');
  assert.deepEqual(payload.context.weatherForecast.sevenDayForecast.time, ['2026-12-11']);
  assert.deepEqual(payload.context, context);
});

test('AI chat proxy reports Ollama failures and timeouts instead of returning a fallback answer', async (t) => {
  const priorSecret = process.env.JWT_SECRET;
  const secret = crypto.randomBytes(32).toString('hex');
  process.env.JWT_SECRET = secret;
  const contextLoader = async () => ({ context: {}, evidence: {} });
  const aiRouter = require('../../src/routes/aiRoutes').createAiRouter({
    contextLoader,
    serviceUrl: 'http://fastapi.test',
    timeoutMs: 135000,
    fetchImpl: async () => new Response(JSON.stringify({ detail: 'Ollama is unavailable or timed out.' }), { status: 502, headers: { 'content-type': 'application/json' } }),
  });
  const app = express();
  app.use(express.json()); app.use('/api', aiRouter);
  app.use((error, _req, res, _next) => res.status(error.statusCode || 500).json({ message: error.message }));
  const server = await new Promise((resolve) => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (priorSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = priorSecret;
  });
  const token = jwt.sign({ sub: 'ai-failure-test' }, secret, { issuer: 'harvestiq' });
  const url = `http://127.0.0.1:${server.address().port}/api/ai/chat`;
  const failedResponse = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ question: 'Explain my data' }) });
  assert.equal(failedResponse.status, 502);
  assert.match((await failedResponse.json()).message, /Ollama is unavailable/);

  const timeoutRouter = require('../../src/routes/aiRoutes').createAiRouter({
    contextLoader,
    serviceUrl: 'http://fastapi.test',
    timeoutMs: 135000,
    fetchImpl: async () => { throw Object.assign(new Error('internal timeout'), { name: 'TimeoutError' }); },
  });
  const timeoutApp = express();
  timeoutApp.use(express.json()); timeoutApp.use('/api', timeoutRouter);
  timeoutApp.use((error, _req, res, _next) => res.status(error.statusCode || 500).json({ message: error.message }));
  const timeoutServer = await new Promise((resolve) => { const listener = timeoutApp.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(async () => new Promise((resolve) => timeoutServer.close(resolve)));
  const timeoutResponse = await fetch(`http://127.0.0.1:${timeoutServer.address().port}/api/ai/chat`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ question: 'Explain my data' }) });
  assert.equal(timeoutResponse.status, 503);
  assert.match((await timeoutResponse.json()).message, /request timed out/);
});
