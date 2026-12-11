# HarvestIQ

**AI-powered post-harvest intelligence for better-informed crop, storage, and market decisions.**

HarvestIQ is a full-stack agriculture project that brings crop and harvest records, storage observations, loss assessments, market-price history, location forecasts, and an AI assistant into one workspace. It demonstrates how application data and transparent analytical methods can help farmers and agricultural businesses reason about post-harvest risk.

> **Project scope:** HarvestIQ is a local-first college project and demonstration, not a production service or source of validated agronomic advice. Crop estimates use rules rather than trained field-validated models. The tomato forecast is an experimental persistence baseline whose source price unit is unverified. See [known limitations](#limitations).

## Problem and approach

Post-harvest decisions often depend on information kept in separate records: what was harvested, how it was stored, what quantity was lost, and what prices were reported nearby. HarvestIQ provides CRUD workflows and connected summaries for these records, then exposes weather and model context through the same application. It distinguishes saved measurements, external forecasts, rule-based estimates, and AI suggestions so users can see what each result represents.

## Features

- **Crop and harvest management:** Store crop details and harvest batches in MongoDB.
- **Storage monitoring:** Record observations, review temperature and humidity history, configure crop thresholds, and view rule-based warnings. The optional simulator is explicitly labeled as simulated data.
- **Spoilage and loss assessment:** Track observed or estimated spoiled quantities and calculate loss percentage from quantities.
- **Loss analytics:** View total assessments, quantities, weighted loss percentage, and supported crop/history breakdowns using saved assessment records.
- **Tomato market intelligence:** Browse historical records and 7- or 14-day reference forecasts for the supported Bowenpally APMC series.
- **Weather monitoring:** Search a location and retrieve current conditions plus a seven-day forecast from Open-Meteo.
- **AI Agricultural Assistant:** Ask contextual questions using available HarvestIQ records, recent conversation turns, and cached location forecast context. Ollama with Qwen 2.5 3B is the default local provider.
- **Authentication:** Registration and login protect workspace APIs. Current accounts share the same workspace; records are not isolated per user.

## Screenshots

No genuine application UI screenshots are currently stored in the repository, so none are shown here. The images in [`docs/eda_charts/`](docs/eda_charts/) are exploratory data-analysis charts, not dashboard screenshots. Real dashboard captures can be added to this section when available.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Axios, Recharts, CSS |
| Application API | Node.js, Express 5, Mongoose, Zod |
| Database | MongoDB |
| ML and AI API | Python, FastAPI, Pandas, NumPy, scikit-learn |
| Local generative AI | Ollama, Qwen 2.5 3B (optional OpenAI provider) |
| Weather data | Open-Meteo geocoding and forecast APIs |

## Architecture

```text
React 19 + Vite
      │  authenticated /api requests
      ▼
Express 5 ───────────────► MongoDB
   │                        crops, batches, observations,
   │                        assessments, prices, predictions
   ├─────────────────────► FastAPI ML service
   │                         rule-based estimates, tomato
   │                         reference forecast, AI chat/explain
   │                              │
   │                              └────► Ollama / Qwen 2.5 3B
   └─────────────────────► Open-Meteo
                             geocoding and weather forecasts
```

The browser uses Express as its primary API. Express validates requests, persists application records with Mongoose, and proxies authenticated AI/ML operations to FastAPI. The React development server proxies `/api` to Express. Weather requests also go through Express; external weather values are labeled as forecasts rather than farm sensor readings.

## Prerequisites

- Git
- Node.js **20.19+** or **22.12+** with npm (required by the current Vite toolchain)
- Python 3.11+ with `venv`
- MongoDB running locally at `127.0.0.1:27017`
- For local AI chat: Ollama running at `127.0.0.1:11434` with `qwen2.5:3b` downloaded
- Internet access for Open-Meteo location search and forecast requests

Ollama is only needed for the generative assistant. The default local provider requires no OpenAI API key. The other dashboard features use the local Express, MongoDB, and FastAPI services.

## Installation and configuration

Clone the repository and install each service's dependencies from the project root in PowerShell:

```powershell
git clone https://github.com/vishnuvardhangodaba-beep/HarvestIQ.git
cd HarvestIQ

Push-Location client
npm ci
Pop-Location

Push-Location server
npm ci
Pop-Location

Push-Location ml-service
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Pop-Location
```

### Express environment

Create `server/.env` from the example only if the file does not already exist. Keep the local MongoDB URI and set a private random JWT secret. Do not commit `.env` or put secrets in frontend `VITE_*` variables.

```powershell
if (-not (Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
notepad server/.env
```

`server/.env.example` documents the defaults, including `PORT=5000`, `MONGODB_URI=mongodb://127.0.0.1:27017/harvestiq`, `ML_SERVICE_URL=http://127.0.0.1:8000`, and `CORS_ORIGIN=http://localhost:5173`. Replace the example `JWT_SECRET` with at least 32 cryptographically random bytes. To generate a value locally, run this command and paste the result directly into `server/.env`; do not share it:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

### FastAPI and AI provider environment

FastAPI defaults to Ollama at `http://127.0.0.1:11434` with model `qwen2.5:3b`. Pull the model once:

```powershell
ollama pull qwen2.5:3b
```

Uvicorn does **not** automatically load `.env` files. The `ml-service/.env.example` file documents names and defaults; set overrides in the PowerShell process that starts FastAPI. OpenAI remains optional and is only used when `AI_PROVIDER=openai` and a server-side `OPENAI_API_KEY` is configured. No OpenAI key is required for Ollama.

Optional client settings are in `client/.env.example`; the default API base is `/api`. All three `.env.example` files are templates and contain no production credentials.

| Variable | Service | Purpose / default |
| --- | --- | --- |
| `PORT` | Express | API port; `5000` |
| `MONGODB_URI` | Express | Local database URI; default targets `harvestiq` on `127.0.0.1:27017` |
| `JWT_SECRET` | Express | Required private signing secret; generate a random value locally |
| `ML_SERVICE_URL` | Express | FastAPI base URL; `http://127.0.0.1:8000` |
| `ML_SERVICE_TIMEOUT_MS` | Express | ML proxy timeout; `5000` ms |
| `AI_REQUEST_TIMEOUT_MS` | Express | AI proxy timeout; `135000` ms |
| `CORS_ORIGIN` | Express | Allowed browser origin; `http://localhost:5173` |
| `VITE_API_BASE_URL` | React | API base path; `/api` |
| `VITE_AI_CHAT_TIMEOUT_MS` | React | Browser chat timeout; `140000` ms |
| `AI_PROVIDER` | FastAPI | Defaults to `ollama`; `deterministic` and optional `openai` are supported choices |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS` | FastAPI | Defaults: local Ollama URL, `qwen2.5:3b`, and `120` seconds |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | FastAPI | Optional; used only when `AI_PROVIDER=openai`, and kept on the Python service |

## Run the application

Start local MongoDB and Ollama first (Ollama is needed only for chat). Then open three PowerShell terminals from the project root:

**Terminal 1 — FastAPI ML and AI service**

```powershell
cd ml-service
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Terminal 2 — Express API**

```powershell
cd server
npm run dev
```

**Terminal 3 — React frontend**

```powershell
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Local service checks:

- Express and MongoDB: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- Express-to-FastAPI status: [http://localhost:5000/api/ml/status](http://localhost:5000/api/ml/status)
- FastAPI: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

## AI, ML, and data notes

- **Shelf life and spoilage risk:** Transparent rule-based planning estimates, not trained or validated crop-specific ML predictions. The risk score is not a calibrated probability.
- **Post-harvest loss:** Arithmetic from reported harvested and spoiled/current quantities; estimates are not model-inferred outcomes.
- **Tomato market forecast:** `tomato-persistence-v1` repeats the latest daily median from the exact source label Bowenpally APMC. Chronological validation compared persistence with Random Forest, Extra Trees, HistGradientBoosting, and Ridge; none improved validation MAE. The forecast is a reference baseline, not selling advice.
- **Market data limitation:** The CSV does not establish the price unit. API values and evaluation metrics remain in the unverified raw source scale; they are not converted to INR/quintal. See [forecast methodology and evaluation](docs/tomato-forecasting-implementation.md).
- **Generative AI:** FastAPI sends the question, bounded HarvestIQ context, and up to 12 prior turns to Ollama's chat API. Express supplies available crop, batch, storage, loss, market, forecast, and cached weather context. Ollama failures return an error rather than a fabricated answer. OpenAI is an optional server-side provider.
- **Weather:** Open-Meteo provides location forecasts. City weather does not establish field rainfall, soil moisture, crop stage, or a farm irrigation requirement.

## API overview

The frontend calls the Express API at `/api`. Registration, login, and health routes are public; workspace records, AI, weather, estimate, and forecast operations require a valid session. The main route groups are:

| Area | Routes |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| Records | CRUD at `/crops`, `/batches`, `/storage-observations`, `/loss-assessments`, `/price-records`, `/predictions` |
| Storage intelligence | `/storage-analytics`, `/storage-thresholds/:cropId`, demo-mode simulator routes |
| Estimates and forecast | `/ml/shelf-life`, `/ml/spoilage-risk`, `/ml/loss-estimate`, `GET /ml/tomato-market-forecast?horizon=7` or `?horizon=14` |
| AI assistant | `POST /ai/chat`, `POST /ai/explain` |
| Weather | `/weather/search`, `/weather/forecast` |
| Service health | `GET /health`, `GET /ml/status` |

FastAPI endpoints are documented in [the API reference](docs/api-documentation.md) and [ML service guide](docs/ml-documentation.md). The frontend does not call MongoDB, Ollama, or Open-Meteo directly.

## Tests and build

```powershell
Push-Location client
npm run test:unit
npm run build
Pop-Location

Push-Location server
npm run test:unit
Pop-Location

Push-Location ml-service
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
Pop-Location
```

The MongoDB CRUD integration suite must use the isolated local `harvestiq_test` database through `HARVESTIQ_TEST_MONGODB_URI`. It rejects the normal `harvestiq` database and only cleans records created by that test run. Follow [the isolated test setup](docs/isolated-test-database-setup.md); never use normal application data for test fixtures.

## Future enhancements

- Capture and add genuine dashboard screenshots.
- Confirm source price units and market identifiers, then expand verified historical market data before considering more advanced forecast models.
- Collect verified, consented shelf-life and spoilage outcomes before training and validating crop-specific models.
- Add per-user data ownership and account recovery before supporting multiple independent customers.
- Integrate verified field sensors and agronomic data sources for field-specific recommendations.
- Complete production hardening, including TLS/reverse proxy, security headers, monitoring, and deployment-specific secret management.

## Limitations

HarvestIQ is a local demonstration and is **not safe to expose publicly** in its current form. Authenticated accounts share one workspace; there is no per-user record isolation, email verification, password recovery, MFA, or role system. The project has no production TLS/reverse-proxy or security-header configuration. Rule-based estimates and AI suggestions are not substitutes for validated agronomic guidance. Review the [deployment guide](docs/deployment-guide.md), [data quality report](docs/data-quality-report.md), and [architecture](docs/architecture.md) before extending or deploying the system.

## Project structure

- `client/` — React/Vite dashboard and API client
- `server/` — Express API, MongoDB models, authentication, validation, and proxies
- `ml-service/` — FastAPI estimates, tomato reference forecast, and AI provider integration
- `data/` — preserved raw and processed market datasets
- `scripts/` — reproducible data preparation and forecast evaluation
- `docs/` — architecture, APIs, ML, datasets, quality, testing, and deployment notes
