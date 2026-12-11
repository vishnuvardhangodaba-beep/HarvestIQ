# HarvestIQ web client

React 19 and Vite frontend for the HarvestIQ agricultural intelligence dashboard. The client uses the shared Axios API client and the Vite `/api` proxy to reach Express; it does not call MongoDB, FastAPI, Ollama, or Open-Meteo directly.

## Local development

From this directory:

```powershell
npm ci
npm run dev
```

The development server is available at `http://localhost:5173`. Start the Express API, MongoDB, and FastAPI/Ollama services as described in the [root setup guide](../README.md). Optional client settings are listed in `.env.example`; provider credentials must never be added to a `VITE_*` variable.

## Checks

```powershell
npm run test:unit
npm run build
npm run lint
```
