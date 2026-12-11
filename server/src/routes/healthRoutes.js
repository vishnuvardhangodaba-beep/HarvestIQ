const express = require('express');
const { mongoose } = require('../config/db');
const router = express.Router();
router.get('/health', (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'degraded',
    message: 'HarvestIQ backend is running',
    database: databaseConnected ? 'connected' : 'disconnected',
  });
});
module.exports = router;
