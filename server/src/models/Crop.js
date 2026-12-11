const mongoose = require('mongoose');

const cropSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  category: { type: String, trim: true },
  varieties: [{ type: String, trim: true }],
  recommendedStorage: {
    temperatureMinC: Number,
    temperatureMaxC: Number,
    humidityMinPct: Number,
    humidityMaxPct: Number,
    source: String,
  },
}, { timestamps: true });

module.exports = mongoose.model('Crop', cropSchema);
