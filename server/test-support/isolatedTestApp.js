'use strict';

const { connectTestDatabase, TEST_DATABASE_NAME } = require('./testDatabase');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');

async function startIsolatedTestApp() {
  // Validate the test-only URI before loading routes/models. Do not import
  // src/server.js: that is the normal application bootstrap.
  const connection = await connectTestDatabase();
  process.env.JWT_SECRET ||= randomBytes(32).toString('hex');
  const token = jwt.sign({ sub: 'isolated-integration-test', email: 'isolated-test@harvestiq.invalid' }, process.env.JWT_SECRET, { expiresIn: '1h', issuer: 'harvestiq' });
  const app = require('../src/app');
  const server = app.listen(0, '127.0.0.1');

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}/api`,
    databaseName: TEST_DATABASE_NAME,
    authCookie: `harvestiq_session=${encodeURIComponent(token)}`,
    mongoose: connection.mongoose,
    async close() {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      await connection.mongoose.disconnect();
    },
  };
}

module.exports = { startIsolatedTestApp };
