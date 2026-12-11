'use strict';
const express = require('express');
const { z } = require('zod');
const requireAuth = require('../middleware/requireAuth');
const { weatherService } = require('../services/weather');

const searchSchema = z.object({ name: z.string().trim().min(2).max(100) });
const forecastSchema = z.object({
  latitude: z.coerce.number().finite().min(-90).max(90),
  longitude: z.coerce.number().finite().min(-180).max(180),
  name: z.string().trim().min(1).max(100).optional(),
  admin1: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  countryCode: z.string().trim().max(2).optional(),
});

function createWeatherRouter(service = weatherService) {
  const router = express.Router();
  router.get('/weather/search', requireAuth, async (req, res, next) => {
    try { const { name } = searchSchema.parse(req.query); res.json({ results: await service.searchLocations(name) }); }
    catch (error) { next(error); }
  });
  router.get('/weather/forecast', requireAuth, async (req, res, next) => {
    try {
      const input = forecastSchema.parse(req.query);
      const location = { name: input.name || 'Selected location', admin1: input.admin1 || null, country: input.country || null, countryCode: input.countryCode || null, latitude: input.latitude, longitude: input.longitude };
      res.json(await service.getForecast({ latitude: input.latitude, longitude: input.longitude, location }));
    } catch (error) { next(error); }
  });
  return router;
}
const router = createWeatherRouter();
router.createWeatherRouter = createWeatherRouter;
module.exports = router;
