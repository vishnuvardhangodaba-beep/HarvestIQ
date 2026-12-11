const mongoose = require('mongoose');

const priceRecordSchema = new mongoose.Schema({
  crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', index: true },
  cropName: { type: String, trim: true },
  market: { type: String, required: true, trim: true, index: true },
  region: String,
  date: { type: Date, required: true, index: true },
  minPrice: Number,
  maxPrice: Number,
  modalPrice: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  unit: { type: String, required: true },
  source: String,
  sourceRecordId: String,
}, { timestamps: true });

priceRecordSchema.index({ cropName: 1, market: 1, date: 1 }, { unique: true, sparse: true });
module.exports = mongoose.model('PriceRecord', priceRecordSchema);
