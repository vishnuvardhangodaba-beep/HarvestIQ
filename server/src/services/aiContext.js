'use strict';
const Crop = require('../models/Crop');
const Batch = require('../models/Batch');
const StorageObservation = require('../models/StorageObservation');
const LossAssessment = require('../models/LossAssessment');
const PriceRecord = require('../models/PriceRecord');
const Prediction = require('../models/Prediction');
const mongoose = require('mongoose');
const { weatherService } = require('./weather');

function dateValue(value) { if (!value) return null; const parsed = value instanceof Date ? value : new Date(value); return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null; }
function batchDetails(batch) {
  if (!batch) return null;
  return {
    crop: batch.crop?.name || null,
    variety: batch.variety || null,
    harvestedAt: dateValue(batch.harvestedAt),
    quantity: batch.quantity,
    quantityUnit: batch.quantityUnit,
    location: batch.location?.name || batch.location?.district || null,
    initialQuality: batch.initialQuality || null,
  };
}

function assistantWeatherContext(weather) {
  if (!weather) return { status: 'unavailable', reason: 'No recent weather forecast has been retrieved in this application session.' };
  return {
    status: 'available',
    type: 'external weather forecast, not a farm sensor reading',
    source: weather.source,
    location: weather.location,
    observationTime: weather.current?.time || null,
    retrievedAt: weather.retrievedAt,
    timezone: weather.timezone,
    currentForecastConditions: weather.current,
    sevenDayForecast: weather.daily,
  };
}

async function loadAiContext({ mlServiceUrl = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000', timeoutMs = Number(process.env.ML_SERVICE_TIMEOUT_MS || 5000) } = {}) {
  if (mongoose.connection.readyState !== 1) throw Object.assign(new Error('HarvestIQ database is unavailable; saved records could not be loaded.'), { statusCode: 503 });
  const [crops, batches, observations, assessments, prices, predictions, counts] = await Promise.all([
    Crop.find().select('name category varieties recommendedStorage').limit(30).lean(),
    Batch.find().sort({ harvestedAt: -1 }).limit(30).populate('crop', 'name recommendedStorage').lean(),
    StorageObservation.find().sort({ observedAt: -1 }).limit(20).populate({ path: 'batch', select: 'crop variety quantity quantityUnit harvestedAt location initialQuality', populate: { path: 'crop', select: 'name recommendedStorage' } }).lean(),
    LossAssessment.find().sort({ recordedAt: -1 }).limit(20).populate({ path: 'batch', select: 'crop variety quantity quantityUnit harvestedAt', populate: { path: 'crop', select: 'name' } }).lean(),
    PriceRecord.find().sort({ date: -1 }).limit(30).lean(),
    Prediction.find({ feature: 'marketPrice' }).sort({ createdAt: -1 }).limit(10).lean(),
    Promise.all([Crop, Batch, StorageObservation, LossAssessment, PriceRecord, Prediction].map((Model) => Model.countDocuments())),
  ]);

  let marketForecast = { status: 'unavailable', reason: 'Forecast service did not return data.' };
  try {
    const response = await fetch(`${mlServiceUrl.replace(/\/$/, '')}/forecast/tomato?horizon=7`, { signal: AbortSignal.timeout(timeoutMs) });
    const data = await response.json().catch(() => ({}));
    if (response.ok) marketForecast = {
      status: 'available',
      data: {
        market: data.market,
        priceUnitStatus: data.priceUnitStatus,
        priceUnitNote: data.priceUnitNote,
        model: data.model,
        historical: (data.historical || []).slice(-14),
        forecast: data.forecast || [],
        evaluation: data.evaluation,
        dataCoverage: data.dataCoverage,
        warnings: data.warnings,
      },
    };
    else marketForecast = { status: 'unavailable', reason: data.detail || 'Forecast service rejected the request.' };
  } catch {
    marketForecast = { status: 'unavailable', reason: 'Forecast service is not reachable.' };
  }

  const latestWeather = weatherService.getLatestWeather();
  const weatherContext = assistantWeatherContext(latestWeather);

  const context = {
    recordCounts: Object.fromEntries(['crops', 'harvestBatches', 'storageObservations', 'lossAssessments', 'marketPriceRecords', 'savedMarketPredictions'].map((key, index) => [key, counts[index]])),
    operationalDataAvailability: {
      soilMoistureReadings: false,
      localWeatherForecasts: false,
      externalWeatherForecast: Boolean(latestWeather),
      irrigationSchedules: false,
      cropWaterRequirements: false,
    },
    crops: crops.map((crop) => ({ name: crop.name, category: crop.category || null, varieties: crop.varieties || [], recommendedStorage: crop.recommendedStorage || null })),
    harvestBatches: batches.map(batchDetails),
    storageObservations: observations.map((record) => ({ observedAt: dateValue(record.observedAt), temperatureC: record.temperatureC ?? null, humidityPct: record.humidityPct ?? null, co2Ppm: record.co2Ppm ?? null, storageType: record.storageType || null, notes: record.notes?.slice(0, 300) || null, source: record.source, batch: batchDetails(record.batch), crop: record.batch?.crop?.name || null, recommendedStorage: record.batch?.crop?.recommendedStorage || null })),
    lossAssessments: assessments.map((record) => ({ recordedAt: dateValue(record.recordedAt), harvestedQuantity: record.startingQuantity, saleableQuantity: record.saleableQuantity ?? null, spoiledQuantity: record.spoiledQuantity ?? null, rejectedQuantity: record.rejectedQuantity ?? null, lossQuantity: record.lossQuantity ?? null, lossPct: record.lossPct ?? null, unit: record.quantityUnit, reason: record.reason?.slice(0, 300) || null, source: record.source, batch: batchDetails(record.batch) })),
    marketPriceRecords: prices.map((record) => ({ date: dateValue(record.date), crop: record.cropName || null, market: record.market, region: record.region || null, minPrice: record.minPrice ?? null, maxPrice: record.maxPrice ?? null, modalPrice: record.modalPrice, currency: record.currency || null, unit: record.unit, source: record.source || null })),
    savedMarketPredictions: predictions.map((record) => ({ createdAt: dateValue(record.createdAt), prediction: record.prediction, unit: record.unit || null, modelName: record.modelName || null, modelVersion: record.modelVersion || null, explanation: record.explanation?.slice(0, 300) || null })),
    tomatoMarketForecast: marketForecast,
    weatherForecast: weatherContext,
  };
  return {
    context,
    evidence: {
      recordCounts: context.recordCounts,
      latestStorageObservation: context.storageObservations[0]?.observedAt || null,
      latestLossAssessment: context.lossAssessments[0]?.recordedAt || null,
      latestSavedMarketPrice: context.marketPriceRecords[0]?.date || null,
      tomatoForecastStatus: marketForecast.status,
      weatherForecastStatus: weatherContext.status,
      operationalDataAvailability: context.operationalDataAvailability,
      includedRecentRecords: { storageObservations: context.storageObservations.length, lossAssessments: context.lossAssessments.length, marketPriceRecords: context.marketPriceRecords.length },
    },
  };
}

module.exports = { loadAiContext, batchDetails, assistantWeatherContext };
