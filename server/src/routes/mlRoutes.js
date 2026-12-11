'use strict';
const express = require('express');
const { z } = require('zod');
const router = express.Router();
const requireAuth = require('../middleware/requireAuth');
const base = (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const timeout = Number(process.env.ML_SERVICE_TIMEOUT_MS || 5000);
async function call(path, body) {
  let response;
  try { response = await fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) }); }
  catch (e) { const err = new Error(`ML service unavailable: ${e.message}`); err.statusCode = 503; throw err; }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) { const err = new Error(result.detail || 'ML request rejected'); err.statusCode = response.status === 422 ? 422 : 502; throw err; }
  return result;
}
router.get('/ml/status', async (_req, res) => {
  try { const r = await fetch(`${base}/health`, { signal: AbortSignal.timeout(timeout) }); res.status(r.ok ? 200 : 503).json(await r.json()); }
  catch { res.status(503).json({ status: 'unavailable', service: 'ML service' }); }
});
router.use(requireAuth);
router.get('/ml/tomato-market-forecast', async (req, res, next) => {
  try {
    const query = z.object({
      market: z.literal('Bowenpally APMC').default('Bowenpally APMC'),
      horizon: z.coerce.number().int().min(1).max(14).default(7),
    }).parse(req.query);
    const params = new URLSearchParams({ market: query.market, horizon: String(query.horizon) });
    let response;
    try {
      response = await fetch(`${base}/forecast/tomato?${params}`, { signal: AbortSignal.timeout(timeout) });
    } catch (e) {
      const err = new Error(`ML service unavailable: ${e.message}`); err.statusCode = 503; throw err;
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(result.detail || 'Tomato forecast request rejected');
      err.statusCode = response.status === 422 ? 422 : response.status >= 500 ? 503 : 502;
      throw err;
    }
    res.json(result);
  } catch (e) { next(e); }
});
router.post('/ml/shelf-life', async (req, res, next) => { try { const v = z.object({ crop: z.string().min(1), harvested_at: z.string().date(), temperature_c: z.number().optional(), humidity_pct: z.number().min(0).max(100).optional(), storage_type: z.string().optional() }).parse(req.body); res.json(await call('/predict/shelf-life', v)); } catch(e) { next(e); } });
router.post('/ml/spoilage-risk', async (req, res, next) => { try { const v = z.object({ crop: z.string().min(1), temperature_c: z.number().optional(), humidity_pct: z.number().min(0).max(100).optional(), days_in_storage: z.number().min(0).default(0) }).parse(req.body); res.json(await call('/assess/spoilage-risk', v)); } catch(e) { next(e); } });
router.post('/ml/loss-estimate', async (req, res, next) => { try { const v = z.object({ harvested_quantity: z.number().positive(), current_quantity: z.number().nonnegative(), quantity_unit: z.string().min(1) }).parse(req.body); res.json(await call('/estimate/loss', v)); } catch(e) { next(e); } });
router.post('/ai/explain', async (req, res, next) => { try { const v = z.record(z.string(), z.unknown()).parse(req.body); res.json(await call('/explain', v)); } catch(e) { next(e); } });
module.exports = router;
