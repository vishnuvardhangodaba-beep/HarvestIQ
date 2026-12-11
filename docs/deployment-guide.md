# Development and deployment guide

## Local development

Prerequisites: Node.js compatible with the lockfile, Python 3.11+ compatible with pinned requirements, and local MongoDB. From repository root, in separate terminals:

1. Ensure Ollama is running locally and has `qwen2.5:3b`; then `cd ml-service; .\.venv\Scripts\Activate.ps1; uvicorn app.main:app --host 127.0.0.1 --port 8000`
2. `cd server; Copy-Item .env.example .env` (only if `.env` does not already exist); set local `MONGODB_URI=mongodb://127.0.0.1:27017/harvestiq` and replace `JWT_SECRET` with at least 32 cryptographically random bytes; keep `ML_SERVICE_URL=http://127.0.0.1:8000`; `npm ci; npm run dev`
3. FastAPI defaults to `AI_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://127.0.0.1:11434`, `OLLAMA_MODEL=qwen2.5:3b`, and `OLLAMA_TIMEOUT_SECONDS=120`. Express defaults `AI_REQUEST_TIMEOUT_MS=135000`; the client defaults `VITE_AI_CHAT_TIMEOUT_MS=140000`. No OpenAI key is required for the local provider. To explicitly use deterministic summaries set `AI_PROVIDER=deterministic`; optional OpenAI explanations require `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and optionally `OPENAI_MODEL`. Set values in the FastAPI process environment; Uvicorn does not automatically read `.env`. Never commit keys.
4. `cd client; npm ci; npm run dev`

Open `http://localhost:5173`. Do not overwrite an existing `.env`; edit it carefully and keep it untracked. Set `ML_SERVICE_URL` and `ML_SERVICE_TIMEOUT_MS` on the server. The browser needs no direct ML URL.

## Production preparation

Build the client with `cd client; npm ci; npm run build`; serve `client/dist` using a static host and route `/api` to Express. Install server dependencies with `cd server; npm ci` and launch `npm start`. Install Python requirements with `python -m pip install -r ml-service/requirements.txt`; launch `uvicorn app.main:app --host 0.0.0.0 --port 8000` on a private network and set `ML_SERVICE_URL` accordingly. Configure MongoDB with a private, backed-up deployment URI only after changing the project's local-only database guard deliberately and reviewing the security implications.

Authentication is enabled for application CRUD, analytics, and estimate endpoints. Accounts share a workspace; no per-user record isolation, password reset, email verification, MFA, or role system exists. The repository has no production TLS/reverse-proxy config, security-header/CSP policy, container manifests, or cloud deployment credentials. It is not safe to expose the current API publicly. The estimators are illustrative rules and should not be marketed as validated ML. ML-service `.env.example` values must be supplied to the process environment; Uvicorn does not automatically read it.

## Database and data preparation

Start local MongoDB before Express. The default normal database is `harvestiq`; demo and test modes are isolated names. `cd server; $env:HARVESTIQ_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/harvestiq_test'; npm run test:isolated`. To prepare a manually verified source CSV, use `python scripts/prepare_agmarknet_tomato.py --input data/raw/<verified-file>.csv --download-date YYYY-MM-DD`; inspect outputs before any explicit overwrite option.
