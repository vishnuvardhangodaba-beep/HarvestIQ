const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
  feature: { type: String, enum: ['shelfLife', 'spoilageRisk', 'marketPrice', 'loss'], required: true },
  prediction: { type: mongoose.Schema.Types.Mixed, required: true },
  unit: String,
  predictionType: { type: String, enum: ['ml', 'rule', 'estimate', 'calculation'], required: true },
  confidenceOrInterval: mongoose.Schema.Types.Mixed,
  modelName: String,
  modelVersion: String,
  inputSnapshot: mongoose.Schema.Types.Mixed,
  explanation: String,
}, { timestamps: true });

module.exports = mongoose.model('Prediction', predictionSchema);
