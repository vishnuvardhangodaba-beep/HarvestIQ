'use strict';
const express = require('express');
const { z } = require('zod');
const requireAuth = require('../middleware/requireAuth');
const { loadAiContext } = require('../services/aiContext');

const requestSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(3000) })).max(12).default([]),
});

function createAiRouter({
  contextLoader = loadAiContext,
  fetchImpl = fetch,
  serviceUrl = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000',
  timeoutMs: configuredTimeoutMs = process.env.AI_REQUEST_TIMEOUT_MS || 135000,
} = {}) {
  const router = express.Router();
  const mlServiceUrl = serviceUrl.replace(/\/$/, '');
  const parsedTimeoutMs = Number(configuredTimeoutMs);
  const requestTimeoutMs = Number.isFinite(parsedTimeoutMs) && parsedTimeoutMs > 0 ? parsedTimeoutMs : 135000;

  router.post('/ai/chat', requireAuth, async (req, res, next) => {
    try {
      const input = requestSchema.parse(req.body);
      const { context, evidence } = await contextLoader({ mlServiceUrl, timeoutMs: Math.min(requestTimeoutMs, 5000) });
      let response;
      try {
        response = await fetchImpl(`${mlServiceUrl}/chat`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...input, context }),
          signal: AbortSignal.timeout(requestTimeoutMs),
        });
      } catch (error) {
        const unavailable = new Error(`AI service unavailable: ${error.name === 'TimeoutError' ? 'request timed out' : 'could not be reached'}`);
        unavailable.statusCode = 503;
        throw unavailable;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const failure = new Error(result.detail || 'AI response failed.');
        failure.statusCode = response.status >= 500 ? 502 : response.status;
        throw failure;
      }
      res.json({ ...result, evidence });
    } catch (error) { next(error); }
  });

  return router;
}

const router = createAiRouter();
router.createAiRouter = createAiRouter;
module.exports = router;
