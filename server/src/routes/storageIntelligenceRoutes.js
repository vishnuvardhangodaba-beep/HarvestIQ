'use strict';

const express = require('express');
const { z } = require('zod');
const mongoose = require('mongoose');
const Batch = require('../models/Batch');
const Crop = require('../models/Crop');
const StorageObservation = require('../models/StorageObservation');
const StorageThreshold = require('../models/StorageThreshold');
const { createStorageSimulator } = require('../services/storageSimulator');
const { evaluateThresholdAlerts } = require('../services/storageIntelligence');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
router.use(requireAuth);
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid document ID');
const runtimeMode = process.env.HARVESTIQ_RUNTIME_MODE || 'normal';
const simulator = createStorageSimulator({
  mongoose,
  Batch,
  StorageObservation,
  enabled: process.env.HARVESTIQ_ENABLE_STORAGE_SIMULATOR === 'true',
  runtimeMode,
});

const simulationRequest = z.object({
  batchId: objectId,
  intervalSeconds: z.coerce.number().int().min(5).max(60).default(10),
  durationSeconds: z.coerce.number().int().min(30).max(600).default(120),
  maxReadings: z.coerce.number().int().min(1).max(60).default(12),
  baseTemperatureC: z.coerce.number().min(-30).max(70).default(22),
  baseHumidityPct: z.coerce.number().min(0).max(100).default(65),
  temperatureVariationC: z.coerce.number().min(0).max(5).default(1.5),
  humidityVariationPct: z.coerce.number().min(0).max(20).default(5),
  seed: z.coerce.number().int().min(0).max(2147483647).default(7),
});

const thresholdRequest = z.object({
  temperatureMinC: z.coerce.number().min(-30).max(70).optional(),
  temperatureMaxC: z.coerce.number().min(-30).max(70).optional(),
  humidityMinPct: z.coerce.number().min(0).max(100).optional(),
  humidityMaxPct: z.coerce.number().min(0).max(100).optional(),
}).superRefine((value, context) => {
  if (Object.values(value).every((item) => item === undefined)) context.addIssue({ code: 'custom', message: 'Configure at least one user threshold.' });
  if (value.temperatureMinC !== undefined && value.temperatureMaxC !== undefined && value.temperatureMinC > value.temperatureMaxC) context.addIssue({ code: 'custom', path: ['temperatureMaxC'], message: 'Maximum temperature must be greater than or equal to minimum.' });
  if (value.humidityMinPct !== undefined && value.humidityMaxPct !== undefined && value.humidityMinPct > value.humidityMaxPct) context.addIssue({ code: 'custom', path: ['humidityMaxPct'], message: 'Maximum humidity must be greater than or equal to minimum.' });
});

router.get('/storage-simulator/status', (_req, res) => res.json(simulator.status()));

router.post('/storage-simulator/start', async (req, res, next) => {
  try {
    const input = simulationRequest.parse(req.body);
    const run = await simulator.start(input);
    res.status(201).json({ ...run, label: 'SIMULATED', disclaimer: 'Illustrative simulated readings; not physical sensor data or agricultural advice.' });
  } catch (error) { next(error); }
});

router.post('/storage-simulator/stop', (req, res, next) => {
  try {
    const input = z.object({ runId: z.string().uuid() }).parse(req.body);
    simulator.assertDemoTarget();
    res.json(simulator.stop(input.runId));
  } catch (error) { next(error); }
});

router.get('/storage-thresholds/:cropId', async (req, res, next) => {
  try {
    if (!objectId.safeParse(req.params.cropId).success) return res.status(400).json({ message: 'Invalid crop ID.' });
    const threshold = await StorageThreshold.findOne({ crop: req.params.cropId }).lean();
    res.json({ threshold: threshold || null, classification: 'user-configured', disclaimer: 'These thresholds are user-configured and are not verified agricultural recommendations.' });
  } catch (error) { next(error); }
});

router.put('/storage-thresholds/:cropId', async (req, res, next) => {
  try {
    if (!objectId.safeParse(req.params.cropId).success) return res.status(400).json({ message: 'Invalid crop ID.' });
    const values = thresholdRequest.parse(req.body);
    const crop = await Crop.findById(req.params.cropId).select('_id').lean();
    if (!crop) return res.status(404).json({ message: 'Crop not found.' });
    await StorageThreshold.collection.createIndex({ crop: 1 }, { unique: true });
    const allThresholdFields = ['temperatureMinC', 'temperatureMaxC', 'humidityMinPct', 'humidityMaxPct'];
    const unset = Object.fromEntries(allThresholdFields.filter((field) => values[field] === undefined).map((field) => [field, 1]));
    const threshold = await StorageThreshold.findOneAndUpdate(
      { crop: crop._id },
      { $set: { ...values, classification: 'user-configured' }, $unset: unset },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
    ).lean();
    res.json({ threshold, classification: 'user-configured', disclaimer: 'These thresholds are user-configured and are not verified agricultural recommendations.' });
  } catch (error) { next(error); }
});

router.delete('/storage-thresholds/:cropId', async (req, res, next) => {
  try {
    if (!objectId.safeParse(req.params.cropId).success) return res.status(400).json({ message: 'Invalid crop ID.' });
    const result = await StorageThreshold.deleteOne({ crop: req.params.cropId });
    res.json({ message: result.deletedCount ? 'User-configured threshold removed.' : 'No threshold was configured.', deleted: result.deletedCount === 1 });
  } catch (error) { next(error); }
});

router.get('/storage-analytics', async (req, res, next) => {
  try {
    const query = z.object({ batchId: objectId, range: z.enum(['24h', '7d', '30d', 'all']).default('7d') }).parse(req.query);
    const batch = await Batch.findById(query.batchId).select('_id crop').lean();
    if (!batch) return res.status(404).json({ message: 'Batch not found.' });
    const threshold = await StorageThreshold.findOne({ crop: batch.crop }).lean();
    const filter = { batch: batch._id };
    if (query.range !== 'all') {
      const hours = query.range === '24h' ? 24 : query.range === '7d' ? 24 * 7 : 24 * 30;
      filter.observedAt = { $gte: new Date(Date.now() - hours * 60 * 60 * 1000) };
    }
    const result = await StorageObservation.find(filter).sort({ observedAt: -1, _id: -1 }).limit(2001).lean();
    const truncated = result.length > 2000;
    const readings = result.slice(0, 2000).reverse();
    res.json({ batchId: String(batch._id), range: query.range, readings, truncated, threshold: threshold || null, alerts: evaluateThresholdAlerts(readings, threshold) });
  } catch (error) { next(error); }
});

module.exports = { router, simulator };
