const mongoose = require('mongoose');
const { resolveRuntimeDatabase } = require('./runtimeMode');

async function connectDB(options = {}) {
  const config = resolveRuntimeDatabase({
    mode: options.mode || 'normal',
    processUri: options.processUri,
    dotenvUri: options.dotenvUri ?? process.env.MONGODB_URI,
    testUri: options.testUri ?? process.env.HARVESTIQ_TEST_MONGODB_URI,
  });

  mongoose.set('strictQuery', true);
  await mongoose.connect(config.uri, { serverSelectionTimeoutMS: 5000 });
  if (mongoose.connection.name !== config.databaseName) {
    await mongoose.disconnect();
    throw new Error(`Connected database did not match runtime mode ${config.mode}; connection closed.`);
  }
  const models = [
    require('../models/Crop'),
    require('../models/Batch'),
    require('../models/StorageObservation'),
    require('../models/Prediction'),
    require('../models/PriceRecord'),
    require('../models/LossAssessment'),
    require('../models/StorageThreshold'),
    require('../models/User'),
  ];
  const existingCollections = new Set(await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray().then((items) => items.map((item) => item.name)));
  for (const model of models) {
    if (!existingCollections.has(model.collection.name)) {
      await model.createCollection();
    }
  }
  console.log(`MongoDB connected in ${config.mode} mode: ${mongoose.connection.name}`);
  return mongoose.connection;
}

module.exports = { connectDB, mongoose };
