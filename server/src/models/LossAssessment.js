const mongoose = require('mongoose');

const lossAssessmentSchema = new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
  recordedAt: { type: Date, default: Date.now },
  startingQuantity: { type: Number, required: true, min: 0 },
  saleableQuantity: { type: Number, min: 0 },
  spoiledQuantity: { type: Number, min: 0 },
  rejectedQuantity: { type: Number, min: 0 },
  lossQuantity: { type: Number, min: 0 },
  lossPct: { type: Number, min: 0, max: 100 },
  quantityUnit: { type: String, required: true },
  reason: String,
  source: { type: String, enum: ['observed', 'estimated'], default: 'observed' },
}, { timestamps: true });

module.exports = mongoose.model('LossAssessment', lossAssessmentSchema);
