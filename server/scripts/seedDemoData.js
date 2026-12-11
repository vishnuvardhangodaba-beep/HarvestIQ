'use strict';

// Explicitly invoked fixture creation. This script never copies from harvestiq.
const requestedMode = process.env.HARVESTIQ_RUNTIME_MODE;
const processMongoUri = process.env.MONGODB_URI;
require('dotenv').config();
const { resolveRuntimeDatabase } = require('../src/config/runtimeMode');

async function seedDemoData() {
  if (requestedMode !== 'demo') throw new Error('Set HARVESTIQ_RUNTIME_MODE=demo in this PowerShell process before running the demo fixture script.');
  const config = resolveRuntimeDatabase({ mode: 'demo', processUri: processMongoUri, dotenvUri: process.env.MONGODB_URI });
  const mongoose = require('mongoose');
  const Crop = require('../src/models/Crop');
  const Batch = require('../src/models/Batch');
  await mongoose.connect(config.uri, { serverSelectionTimeoutMS: 5000 });
  try {
    if (mongoose.connection.name !== 'harvestiq_demo') throw new Error('Demo fixture creation refused: connected database is not harvestiq_demo.');
    const cropName = 'HarvestIQ Demo Tomato (DEMO DATA)';
    let crop = await Crop.findOne({ name: cropName });
    if (!crop) crop = await Crop.create({ name: cropName, category: 'Demo fixture', varieties: ['Demo variety'] });
    const batchNotes = 'DEMO FIXTURE — created explicitly for storage simulator demonstration; not a production record.';
    let batch = await Batch.findOne({ crop: crop._id, variety: 'Demo variety', notes: batchNotes });
    if (!batch) batch = await Batch.create({ crop: crop._id, variety: 'Demo variety', harvestedAt: new Date(), quantity: 25, quantityUnit: 'kg', location: { name: 'HarvestIQ demo store', district: 'Demo', state: 'Demo' }, initialQuality: 'Demo fixture', notes: batchNotes });
    console.log(`Demo fixture ready in ${mongoose.connection.name}: crop ${crop._id}, batch ${batch._id}`);
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoData().catch((error) => {
  console.error(`Demo fixture setup failed: ${error.message}`);
  process.exitCode = 1;
});
