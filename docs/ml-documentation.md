# ML service and forecasting

## FastAPI service

Run from `ml-service` with the project virtual environment active:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Available routes include `GET /health`, `POST /predict/shelf-life`, `POST /assess/spoilage-risk`, `POST /estimate/loss`, `POST /forecast/tomato`, `POST /explain`, and `POST /chat`. Express proxies authenticated frontend requests to FastAPI; the client does not call the ML service directly.

## AI provider

Ollama is the default provider and uses its native `POST /api/chat` endpoint. Defaults are `AI_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://127.0.0.1:11434`, `OLLAMA_MODEL=qwen2.5:3b`, and `OLLAMA_TIMEOUT_SECONDS=120`. Ollama requires no OpenAI API key. A failed Ollama request is returned as an error; the service does not silently switch to a fabricated response. `AI_PROVIDER=deterministic` explicitly selects the data-only explanation fallback. OpenAI is optional, server-side only, and requires `AI_PROVIDER=openai` plus `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`).

Uvicorn does not load `.env` automatically. Set configuration in the process environment that starts FastAPI. The names and safe defaults are in `ml-service/.env.example`; see [AI assistant configuration](genai-assistant.md) for Ollama setup and context behavior.

## Crop estimates and loss calculations

Shelf-life and spoilage outputs are transparent rule-based planning estimates, not trained or field-validated predictions. They expose the estimation method and factors; the risk score is not a calibrated probability. Loss quantity/percentage is calculated from supplied quantities and is not a model-inferred outcome. No verified labeled examples are available to train crop shelf-life, spoilage classification, or post-harvest-loss models, so no supervised model artifacts or accuracy claims are reported. Crop-specific operational thresholds require authoritative agronomic review.

## Tomato market-price reference forecast

The API provides a `tomato-persistence-v1` last-observation persistence baseline for the supported Bowenpally APMC series. A reproducible chronological evaluation compared persistence with Random Forest, Extra Trees, HistGradientBoosting, and Ridge; persistence had the best validation MAE and was retained as a reference baseline. Reported validation MAE/RMSE/sMAPE were 150.00/218.39/11.18 for persistence versus 165.88/226.59/12.10 for Random Forest, 187.06/247.40/13.22 for Extra Trees, 171.79/229.16/12.38 for HistGradientBoosting, and 200.77/258.21/14.25 for Ridge. On the final chronological 52-date test, persistence scored MAE 119.23, RMSE 187.34, and sMAPE 7.72.

These metrics are in the **raw source scale**. The source does not verify the price unit; market identity and source-row conflicts also need owner review. Thus the output is an experimental persistence baseline, not validated market advice. It must not be converted to a named currency/unit or used as a selling recommendation. Dataset lineage, cleaning, evaluation split, and limitations are detailed in [tomato forecasting implementation](tomato-forecasting-implementation.md) and [data quality report](data-quality-report.md).
