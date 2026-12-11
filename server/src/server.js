const path = require('node:path');
// Resolve the server-local env file regardless of the shell's working directory.
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const requestedMode = process.env.HARVESTIQ_RUNTIME_MODE || 'normal';
const processMongoUri = process.env.MONGODB_URI;
const testMongoUri = process.env.HARVESTIQ_TEST_MONGODB_URI;
const { resolveRuntimeDatabase } = require('./config/runtimeMode');
// Validate the target before loading the HTTP app or attempting a connection.
resolveRuntimeDatabase({ mode: requestedMode, processUri: processMongoUri, dotenvUri: process.env.MONGODB_URI, testUri: testMongoUri });
if (requestedMode === 'test') throw new Error('The normal server cannot run in test mode. Use the isolated test bootstrap (npm test) instead.');
const app = require('./app');
const { connectDB, mongoose } = require('./config/db');
const { stopActiveSimulation } = require('./services/storageSimulator');
const port = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB({ mode: requestedMode, processUri: processMongoUri, dotenvUri: process.env.MONGODB_URI, testUri: testMongoUri });
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    if (requestedMode !== 'normal') {
      process.exitCode = 1;
      return;
    }
  }

  const server = app.listen(port, () => console.log(`HarvestIQ API listening on http://localhost:${port}`));

  const closeGracefully = async () => {
    await new Promise((resolve) => server.close(resolve));
    await stopActiveSimulation();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', closeGracefully);
  process.on('SIGTERM', closeGracefully);
}

startServer();
