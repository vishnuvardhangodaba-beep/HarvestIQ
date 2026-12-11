# HarvestIQ

HarvestIQ is a local-first agricultural intelligence demonstration for crop and harvest-batch records, storage observations, post-harvest loss analysis, tomato market-price references, weather forecasts, and a context-aware agricultural assistant. It is designed for a college project demonstration; it is **not ready for public deployment or operational farming decisions**.

## Architecture

```text
React 19 + Vite  →  Express 5 API  →  MongoDB
                         │
                         ├── FastAPI estimators, tomato reference forecast and AI proxy
                         │      └── Ollama local chat (Qwen 2.5 3B by default)
                         └── Open-Meteo geocoding and weather forecast API
```

The Express API is the frontend's primary interface. FastAPI supplies transparent planning estimators, the evaluated tomato persistence baseline, and the assistant provider integration. Open-Meteo weather is a location forecast, not a farm sensor observation.

## Project layout

- `client/` — React/Vite dashboard and API client.
- `server/` — Express API, Mongoose models, authentication, validation, and service proxies.
- `ml-service/` — FastAPI estimators, forecast, and AI provider integration.
- `data/raw/` and `data/processed/` — preserved source datasets and derived summaries.
- `scripts/` — reproducible data preparation and forecast evaluation tools.
- `docs/` — current setup, architecture, data, testing, and deployment guidance; dated audits are labeled historical.
- `output/pdf/` — retained architecture/development-plan PDF; consult current `docs/` pages for runtime and deployment status.
- `tmp/pdfs/` — local PDF-generation helper and temporary previews, not application runtime files.

## Technology stack

- **Frontend:** React 19, Vite, Axios, Recharts
- **Backend:** Node.js, Express 5, Mongoose, Zod
- **Database:** MongoDB
- **ML and AI service:** Python, FastAPI, Pandas, NumPy, scikit-learn, Ollama
- **External data:** Open-Meteo (no API key for this non-commercial use)

## Features

- Authenticated dashboard with crop, harvest-batch, storage-observation, market-price, and loss-assessment workflows.
- Weighted post-harvest loss analytics based on summed spoiled quantity divided by summed harvested quantity.
- Configurable storage thresholds and explicitly identified demo simulator.
- Rule-based shelf-life and spoilage-risk planning estimates, with transparent quantity-based loss calculations. These are not trained or field-validated models.
- Tomato market-price history and a `Last-observation persistence` forecast reference, evaluated chronologically against candidate regressors. The source's price unit is undocumented, so values remain in the raw source scale and are not selling advice.
- Open-Meteo current conditions and seven-day location forecast.
- Authenticated AI assistant using available application context, session conversation history, and local Ollama/Qwen by default. AI responses are suggestions, not verified measurements.

## Prerequisites

- Windows PowerShell (commands below), Node.js **20.19+** or **22.12+**, and npm.
- Python 3.11+ with `venv` support.
- Local MongoDB running on `127.0.0.1:27017`.
- Ollama running locally on `127.0.0.1:11434`, with `qwen2.5:3b` pulled for chat. No OpenAI key is needed for the default provider.
- Internet access for Open-Meteo search and forecasts.

## Install and configure (PowerShell)

Run from the repository root. Install JavaScript dependencies and create the ML virtual environment:

```powershell
Push-Location client; npm ci; Pop-Location
Push-Location server; npm ci; Pop-Location
Push-Location ml-service
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Pop-Location
```

Create the Express local environment file only if it does not already exist. Keep its `MONGODB_URI` on the local `harvestiq` database and set a private, random `JWT_SECRET` (at least 32 random bytes). Do not replace an existing `.env` or commit it. The example file is a template, not an application configuration.

```powershell
if (-not (Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
notepad server/.env
```

Generate a random secret locally if needed, then enter it directly in `server/.env`; do not put it in a `VITE_*` variable:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Install and start Ollama separately, then pull the configured local model:

```powershell
ollama pull qwen2.5:3b
```

FastAPI reads its configuration from process environment variables; it does **not** automatically load `ml-service/.env.example` as a `.env` file. Defaults already select Ollama and Qwen 2.5 3B. See [AI assistant configuration](docs/genai-assistant.md) if setting values explicitly. OpenAI is optional and must not be configured for the default local setup.

## Run all services locally

Start MongoDB and Ollama first. Then use three PowerShell terminals from the repository root:

```powershell
# Terminal 1: FastAPI
cd ml-service
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```powershell
# Terminal 2: Express
cd server
npm run dev
```

```powershell
# Terminal 3: React/Vite
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Local health checks are [Express](http://localhost:5000/api/health), [Express ML status](http://localhost:5000/api/ml/status), and [FastAPI](http://127.0.0.1:8000/health). The Vite development server proxies `/api` requests to Express.

## Tests and safe MongoDB integration testing

From the repository root:

```powershell
Push-Location client; npm run test:unit; npm run build; Pop-Location
Push-Location server; npm run test:unit; Pop-Location
Push-Location ml-service; .\.venv\Scripts\python.exe -m unittest discover -s tests -v; Pop-Location
```

The CRUD integration suite requires a separate local database named exactly `harvestiq_test`. It only reads `HARVESTIQ_TEST_MONGODB_URI`, refuses any non-local or differently named database, and deletes only IDs created by that run. Never point it at `harvestiq` and never use `MONGODB_URI` for test fixtures. See [isolated MongoDB test setup](docs/isolated-test-database-setup.md) for guarded PowerShell commands and current results.

## Documentation

- [Architecture](docs/architecture.md)
- [API documentation](docs/api-documentation.md)
- [ML documentation](docs/ml-documentation.md)
- [Dataset documentation](docs/dataset-documentation.md)
- [Data quality report](docs/data-quality-report.md)
- [Testing report](docs/testing-report.md)
- [Deployment guide and limitations](docs/deployment-guide.md)
- [Current project status](docs/final-project-status.md)

The application has no production TLS/reverse-proxy setup or per-user record isolation. Do not expose it publicly. Forecast and estimator limitations are documented in the ML, data-quality, deployment, and current-status pages.
