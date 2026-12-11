'use strict';

const mongoose = require('mongoose');

const storageThresholdSchema = new mongoose.Schema({
  crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true, unique: true, index: true },
  temperatureMinC: Number,
  temperatureMaxC: Number,
  humidityMinPct: { type: Number, min: 0, max: 100 },
  humidityMaxPct: { type: Number, min: 0, max: 100 },
  classification: { type: String, enum: ['user-configured'], default: 'user-configured', required: true },
}, { timestamps: true, autoCreate: false, autoIndex: false });

storageThresholdSchema.pre('validate', function validateRanges() {
  const hasAny = ['temperatureMinC', 'temperatureMaxC', 'humidityMinPct', 'humidityMaxPct'].some((key) => this[key] !== undefined);
  if (!hasAny) this.invalidate('temperatureMinC', 'At least one threshold value is required.');
  if (this.temperatureMinC !== undefined && this.temperatureMaxC !== undefined && this.temperatureMinC > this.temperatureMaxC) {
    this.invalidate('temperatureMaxC', 'Maximum temperature must be greater than or equal to minimum temperature.');
  }
  if (this.humidityMinPct !== undefined && this.humidityMaxPct !== undefined && this.humidityMinPct > this.humidityMaxPct) {
    this.invalidate('humidityMaxPct', 'Maximum humidity must be greater than or equal to minimum humidity.');
  }
});

module.exports = mongoose.model('StorageThreshold', storageThresholdSchema);
