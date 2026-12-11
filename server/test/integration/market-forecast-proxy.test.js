'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const express = require('express');
const jwt = require('jsonwebtoken');

const projectRoot = path.resolve(__dirname, '..', '..', '..');
const python = path.join(projectRoot, 'ml-service', '.venv', 'Scripts', 'python.exe');

async function freePort() {
  const probe = net.createServer();
  await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = probe.address();
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

test('authenticated Express market forecast proxy returns actual FastAPI history and rejects anonymous calls', { timeout: 30000 }, async (t) => {
  const mlPort = await freePort();
  const apiPort = await freePort();
  const jwtSecret = crypto.randomBytes(32).toString('hex');
  process.env.JWT_SECRET = jwtSecret;
  process.env.ML_SERVICE_URL = `http://127.0.0.1:${mlPort}`;
  const mlProcess = spawn(python, ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(mlPort)], {
    cwd: path.join(projectRoot, 'ml-service'),
    env: { ...process.env, PYTHONUNBUFFERED: '1' },
    stdio: 'ignore',
  });
  t.after(() => { mlProcess.kill(); delete process.env.JWT_SECRET; delete process.env.ML_SERVICE_URL; });

  const deadline = Date.now() + 15000;
  let mlReady = false;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${mlPort}/health`);
      if (response.ok) { mlReady = true; break; }
    } catch { /* Wait for local FastAPI startup. */ }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  assert.equal(mlReady, true, 'FastAPI should start for the local proxy test');

  const router = require('../../src/routes/mlRoutes');
  const app = express();
  app.use('/api', router);
  app.use((error, _req, res, _next) => res.status(error.statusCode || (error.name === 'ZodError' ? 400 : 500)).json({ message: error.message }));
  const server = await new Promise((resolve) => {
    const listener = app.listen(apiPort, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const anonymous = await fetch(`http://127.0.0.1:${apiPort}/api/ml/tomato-market-forecast`);
  assert.equal(anonymous.status, 401);

  const token = jwt.sign({ sub: 'local-forecast-test' }, jwtSecret, { issuer: 'harvestiq' });
  const response = await fetch(`http://127.0.0.1:${apiPort}/api/ml/tomato-market-forecast?horizon=7`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.market, 'Bowenpally APMC');
  assert.equal(body.priceUnitStatus, 'UNVERIFIED');
  assert.equal(body.dataCoverage.sourceRows, 524);
  assert.equal(body.historical.length, 375);
  assert.equal(body.forecast.length, 7);
  assert.equal(body.model.trained, false);
  const twoWeekResponse = await fetch(`http://127.0.0.1:${apiPort}/api/ml/tomato-market-forecast?horizon=14`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(twoWeekResponse.status, 200);
  const twoWeekBody = await twoWeekResponse.json();
  assert.equal(twoWeekBody.forecast.length, 14);
  assert.ok(twoWeekBody.forecast[0].date < twoWeekBody.forecast[13].date);
});
