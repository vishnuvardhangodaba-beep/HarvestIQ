# HarvestIQ architecture

## Request flow

The React 19/Vite client sends `/api` requests through the Vite proxy to the Express 5 API. Express validates payloads with Zod, persists workspace records through Mongoose/MongoDB, and proxies estimator calls to FastAPI using `ML_SERVICE_URL`. FastAPI returns transparent rule-based estimates; no trained artifact is loaded because no verified target labels exist. Set `ML_SERVICE_TIMEOUT_MS` to bound proxy waits.

## Components

- `client/src/App.jsx`: landing page, record management and overview estimator forms.
- `client/src/components/storage/`: storage history, metrics, alerts, and demo simulator UI.
- `server/src/routes/resourceRoutes.js`: validated CRUD endpoints.
- `server/src/routes/storageIntelligenceRoutes.js`: thresholds, analytics and guarded demo simulator.
- `server/src/routes/mlRoutes.js`: health and validated ML-service proxy.
- `server/src/routes/authRoutes.js`: registration, login, current-session and logout.
- `server/src/routes/weatherRoutes.js` and `server/src/services/weather.js`: authenticated Open-Meteo geocoding and seven-day forecasts with bounded requests and ten-minute in-memory caching.
- `server/src/middleware/requireAuth.js`: JWT validation for protected routes.
- `server/src/config/db.js`: MongoDB connection and explicit normal/demo/test database selection.
- `ml-service/app/main.py`: health, tomato shelf-life, risk, loss and deterministic explanation endpoints.

The dashboard requests weather through Express (`/api/weather/*`). The latest successful forecast remains in the weather service's short-lived memory cache and is included in AI chat context; it is explicitly marked as external forecast/model data, separate from saved farm storage observations. Weather integration does not write to MongoDB.

## Persistence and safety

Normal mode targets only local `harvestiq`; demo mode targets `harvestiq_demo`; isolated integration tests target `harvestiq_test`. The runtime resolver rejects remote hosts and mismatched database names. Test CRUD uses unique run-scoped records and removes only IDs it created. Accounts authenticate into one shared workspace (records are not tenant-isolated). Session JWTs are HTTP-only, SameSite=Lax cookies with an 8-hour lifetime; set a strong `JWT_SECRET`. CORS is origin-limited. The app still lacks production TLS/reverse-proxy/security-header hardening; do not expose it publicly.
