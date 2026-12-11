# HarvestIQ Generative AI Assistant

## Architecture

The authenticated React assistant sends the user's question and up to 12 previous user/assistant messages to `POST /api/ai/chat`. Express validates the request, reads current records from the existing Mongoose models, and asks FastAPI for the current tomato forecast. It sends a bounded context snapshot to FastAPI `POST /chat`. Chat messages are kept in browser `sessionStorage` for the signed-in tab session; the server does not persist chat history. The frontend's chat timeout is 140 seconds; Express allows 135 seconds by default so Ollama's 120-second timeout can finish and return a useful error if needed.

The context includes crop and storage guidance, up to 30 recent harvest batches, the 20 latest storage observations, 20 latest loss assessments, up to 30 saved market-price records, 10 saved market-price predictions, full database record counts, the latest actual tomato forecast/history summary when FastAPI is available, and the most recently retrieved Open-Meteo location forecast while its ten-minute cache is valid. It does not include account emails or password data. Context includes `source` values so simulated observations remain distinguishable. External weather is marked as forecast/model data, not a farm or field sensor observation. HarvestIQ does not store soil-moisture readings, irrigation schedules, or crop-water requirements; these remain unavailable and must not be inferred from city weather.

## Provider behavior

- Ollama is the default provider. FastAPI sends the question, bounded HarvestIQ context, and up to 12 prior turns to the native Ollama `POST /api/chat` endpoint. Defaults are `OLLAMA_BASE_URL=http://127.0.0.1:11434`, `OLLAMA_MODEL=qwen2.5:3b`, and a 120-second request timeout. Ollama does not require an OpenAI API key.
- If Ollama is selected and unavailable, returns an error, or returns an invalid response, the API returns HTTP 502. It never silently switches to the deterministic fallback.
- To explicitly use the data-only deterministic fallback, set `AI_PROVIDER=deterministic`. It reports saved facts only and does not invent agricultural diagnoses, measurements, or prices.
- OpenAI remains optional. With `AI_PROVIDER=openai` and a nonempty `OPENAI_API_KEY` in the FastAPI process environment, FastAPI calls Chat Completions using `OPENAI_MODEL` (default `gpt-4o-mini`). The key stays on the Python service and never reaches React or Express responses.

The `/ai/explain` button on the existing Storage & loss tools sends the displayed estimator result through Express to FastAPI `POST /explain`; it uses the same configured provider. API credentials and local model configuration remain server-side.

The existing `ml-service/.env.example` lists variable names and placeholders. Python does not automatically load `.env`; set values in the environment that starts Uvicorn. In PowerShell, the local Ollama defaults can be made explicit before startup:

```powershell
Set-Location .\ml-service
$env:AI_PROVIDER = "ollama"
$env:OLLAMA_BASE_URL = "http://127.0.0.1:11434"
$env:OLLAMA_MODEL = "qwen2.5:3b"
$env:OLLAMA_TIMEOUT_SECONDS = "120"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Ensure Ollama is running and the configured model has been pulled before starting FastAPI. To use OpenAI instead, set `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and optionally `OPENAI_MODEL` in the FastAPI process environment. Never put provider credentials in a `VITE_*` variable, frontend code, or a committed file.

## Trust and limits

The assistant system prompt treats record text as untrusted, restricts claims to supplied facts, and asks the model to separate stored measurements from AI suggestions. The UI labels the provider and exposes record counts and latest timestamps used as evidence. LLM text can still be wrong; verify decisions against records and authoritative agricultural guidance. The tomato forecast retains its existing warning that its source price unit is unverified. A missing/unreachable forecast is explicitly passed as unavailable instead of creating a forecast value.

The current Mongoose schemas do not attach records to a user account. The assistant reads the same application-wide records that the existing authenticated CRUD endpoints expose; user-specific record isolation requires a future ownership migration and is not implied by this assistant.

## Tests

- FastAPI HTTP tests cover data-only fallback, contextual measurements, invalid questions, and oversized context.
- Express unit tests cover authentication, input validation, history/context forwarding, and network/upstream failure handling without database writes.
- Existing frontend tests and production build cover the assistant UI bundle and its API wiring.
