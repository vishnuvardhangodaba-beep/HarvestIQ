const mongoose = require('mongoose');

const storageObservationSchema = new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
  observedAt: { type: Date, required: true, index: true },
  temperatureC: Number,
  humidityPct: { type: Number, min: 0, max: 100 },
  co2Ppm: Number,
  lightLux: Number,
  storageType: String,
  location: { name: String, district: String, state: String },
  notes: { type: String, trim: true },
  source: { type: String, enum: ['manual', 'sensor', 'import', 'simulated'], default: 'manual' },
  simulationRunId: String,
  simulationSequence: { type: Number, min: 0 },
  simulationProfile: String,
}, { timestamps: true });

module.exports = mongoose.model('StorageObservation', storageObservationSchema);
