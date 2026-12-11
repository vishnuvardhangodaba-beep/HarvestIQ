const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema({
  crop: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true, index: true },
  variety: { type: String, trim: true },
  harvestedAt: { type: Date, required: true },
  location: { name: String, district: String, state: String, country: String },
  quantity: { type: Number, required: true, min: 0 },
  quantityUnit: { type: String, required: true, trim: true },
  maturityAtHarvest: { type: String, trim: true },
  initialQuality: { type: String, trim: true },
  notes: { type: String, trim: true },
}, { timestamps: true });

module.exports = mongoose.model('Batch', batchSchema);
