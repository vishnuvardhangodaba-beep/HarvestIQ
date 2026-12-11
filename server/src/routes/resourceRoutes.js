const express = require('express');
const { z } = require('zod');
const Crop = require('../models/Crop');
const Batch = require('../models/Batch');
const StorageObservation = require('../models/StorageObservation');
const LossAssessment = require('../models/LossAssessment');
const PriceRecord = require('../models/PriceRecord');
const Prediction = require('../models/Prediction');
const requireAuth = require('../middleware/requireAuth');
const { buildLossAnalytics } = require('../services/lossAnalytics');

const router = express.Router();
router.use(requireAuth);
const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid document ID');
const optionalNumber = (constraints = {}) => {
  let number = z.coerce.number();
  if (constraints.min !== undefined) number = number.min(constraints.min);
  if (constraints.max !== undefined) number = number.max(constraints.max);
  return z.preprocess((value) => value === '' || value === null ? undefined : value, number.optional());
};
const requiredNumber = (constraints = {}) => {
  let number = z.coerce.number();
  if (constraints.positive) number = number.positive();
  if (constraints.min !== undefined) number = number.min(constraints.min);
  if (constraints.max !== undefined) number = number.max(constraints.max);
  return z.preprocess((value) => value === '' || value === null ? undefined : value, number);
};
const schemas = {
  crops: z.object({ name: z.string().trim().min(1), category: z.string().optional(), varieties: z.array(z.string()).optional(), recommendedStorage: z.object({ temperatureMinC: optionalNumber(), temperatureMaxC: optionalNumber(), humidityMinPct: optionalNumber({ min: 0, max: 100 }), humidityMaxPct: optionalNumber({ min: 0, max: 100 }), source: z.string().optional() }).optional() }),
  batches: z.object({ crop: id, variety: z.string().optional(), harvestedAt: z.coerce.date(), location: z.object({ name: z.string().optional(), district: z.string().optional(), state: z.string().optional(), country: z.string().optional() }).optional(), quantity: z.coerce.number().positive(), quantityUnit: z.string().trim().min(1), maturityAtHarvest: z.string().optional(), initialQuality: z.string().optional(), notes: z.string().optional() }),
  storage: z.object({ batch: id, observedAt: z.coerce.date(), temperatureC: optionalNumber(), humidityPct: optionalNumber({ min: 0, max: 100 }), co2Ppm: optionalNumber({ min: 0 }), lightLux: optionalNumber({ min: 0 }), storageType: z.string().optional(), location: z.object({ name: z.string().optional(), district: z.string().optional(), state: z.string().optional() }).optional(), notes: z.string().optional(), source: z.enum(['manual','sensor','import']).optional() }),
  losses: z.object({ batch: id, recordedAt: z.coerce.date().optional(), startingQuantity: requiredNumber({ positive: true }), saleableQuantity: optionalNumber({ min: 0 }), spoiledQuantity: optionalNumber({ min: 0 }), rejectedQuantity: optionalNumber({ min: 0 }), quantityUnit: z.string().min(1), reason: z.string().optional(), source: z.enum(['observed','estimated']).optional() }).refine(v => v.spoiledQuantity !== undefined || v.saleableQuantity !== undefined, 'Enter spoiled quantity or saleable quantity').refine(v => v.spoiledQuantity !== undefined ? v.spoiledQuantity <= v.startingQuantity : v.saleableQuantity <= v.startingQuantity, 'Spoiled or saleable quantity cannot exceed starting quantity'),
  prices: z.object({ crop: id.optional(), cropName: z.string().optional(), market: z.string().min(1), region: z.string().optional(), date: z.coerce.date(), minPrice: optionalNumber({ min: 0 }), maxPrice: optionalNumber({ min: 0 }), modalPrice: requiredNumber({ min: 0 }), currency: z.string().default('INR'), unit: z.string().min(1), source: z.string().optional(), sourceRecordId: z.string().optional() }).superRefine((value, ctx) => {
    if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) ctx.addIssue({ code: 'custom', path: ['minPrice'], message: 'Minimum price cannot exceed maximum price.' });
    if (value.minPrice !== undefined && value.minPrice > value.modalPrice) ctx.addIssue({ code: 'custom', path: ['minPrice'], message: 'Minimum price cannot exceed modal price.' });
    if (value.maxPrice !== undefined && value.modalPrice > value.maxPrice) ctx.addIssue({ code: 'custom', path: ['maxPrice'], message: 'Modal price cannot exceed maximum price.' });
  }),
  predictions: z.object({ batch: id, feature: z.enum(['shelfLife','spoilageRisk','marketPrice','loss']), prediction: z.unknown(), unit: z.string().optional(), predictionType: z.enum(['ml','rule','estimate','calculation']), modelName: z.string().optional(), modelVersion: z.string().optional(), explanation: z.string().optional(), inputSnapshot: z.unknown().optional() }),
};
const resources = {
  crops: [Crop, schemas.crops], batches: [Batch, schemas.batches],
  'storage-observations': [StorageObservation, schemas.storage],
  'loss-assessments': [LossAssessment, schemas.losses],
  'price-records': [PriceRecord, schemas.prices], predictions: [Prediction, schemas.predictions],
};

// Register the named analytics path before the generic /:id route below.
router.get('/loss-assessments/analytics', async (_req, res, next) => {
  try {
    const assessments = await LossAssessment.find()
      .select('batch recordedAt startingQuantity spoiledQuantity quantityUnit')
      .lean();
    const batchIds = [...new Set(assessments.map((assessment) => idOf(assessment.batch)).filter(Boolean))];
    const batches = batchIds.length ? await Batch.find({ _id: { $in: batchIds } }).select('crop').lean() : [];
    const cropIds = [...new Set(batches.map((batch) => idOf(batch.crop)).filter(Boolean))];
    const crops = cropIds.length ? await Crop.find({ _id: { $in: cropIds } }).select('name').lean() : [];
    res.json(buildLossAnalytics({ assessments, batches, crops }));
  } catch (error) { next(error); }
});

function idOf(value) {
  return value == null ? '' : String(value);
}

for (const [path, [Model, schema]] of Object.entries(resources)) {
  const base = `/${path}`;
  router.get(base, async (req, res, next) => {
    try {
      const docs = await Model.find().sort({ createdAt: -1 }).limit(250).lean();
      res.json(docs);
    } catch (e) { next(e); }
  });
  router.post(base, async (req, res, next) => {
    try {
      const data = schema.parse(req.body);
      if (path === 'loss-assessments') {
        data.lossQuantity = data.spoiledQuantity ?? data.startingQuantity - data.saleableQuantity;
        data.lossPct = Number((data.lossQuantity / data.startingQuantity * 100).toFixed(2));
      }
      const doc = await Model.create(data);
      res.status(201).json(doc);
    } catch (e) { next(e); }
  });
  router.get(`${base}/:id`, async (req, res, next) => {
    try {
      if (!id.safeParse(req.params.id).success) return res.status(400).json({ message: 'Invalid document ID' });
      const doc = await Model.findById(req.params.id);
      if (!doc) return res.status(404).json({ message: 'Record not found' });
      res.json(doc);
    } catch (e) { next(e); }
  });
  router.put(`${base}/:id`, async (req, res, next) => {
    try {
      if (!id.safeParse(req.params.id).success) return res.status(400).json({ message: 'Invalid document ID' });
      if (path === 'storage-observations') {
        const existing = await Model.findById(req.params.id).select('source').lean();
        if (existing?.source === 'simulated') return res.status(409).json({ message: 'Simulated observations are immutable through manual CRUD.' });
      }
      const data = schema.parse(req.body);
      if (path === 'loss-assessments') {
        data.lossQuantity = data.spoiledQuantity ?? data.startingQuantity - data.saleableQuantity;
        data.lossPct = Number((data.lossQuantity / data.startingQuantity * 100).toFixed(2));
      }
      const doc = await Model.findByIdAndUpdate(req.params.id, data, { returnDocument: 'after', runValidators: true });
      if (!doc) return res.status(404).json({ message: 'Record not found' });
      res.json(doc);
    } catch (e) { next(e); }
  });
  router.delete(`${base}/:id`, async (req, res, next) => {
    try {
      if (!id.safeParse(req.params.id).success) return res.status(400).json({ message: 'Invalid document ID' });
      if (path === 'storage-observations') {
        const existing = await Model.findById(req.params.id).select('source').lean();
        if (existing?.source === 'simulated') return res.status(409).json({ message: 'Simulated observations are immutable through manual CRUD.' });
      }
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) return res.status(404).json({ message: 'Record not found' });
      res.json({ message: 'Record deleted', id: doc.id });
    } catch (e) { next(e); }
  });
}

router.schemas = schemas;
module.exports = router;
