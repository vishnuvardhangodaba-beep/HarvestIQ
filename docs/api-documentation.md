# API reference

Base URL in development: `http://localhost:5000/api`. JSON request/response bodies. Zod failures return HTTP 400; unavailable ML service returns 503; unknown records return 404.

## Authentication

`POST /auth/register` accepts `{name,email,password}` (password 10–128 characters); `POST /auth/login` accepts `{email,password}`. Both set an HTTP-only, SameSite=Lax, 8-hour session cookie. `GET /auth/me` returns the active user and `POST /auth/logout` clears the cookie. Registration/login are rate-limited per process/IP. Set `JWT_SECRET` before use. Resource CRUD, storage intelligence and estimate/explanation POSTs require a valid session; health and ML status remain public. Users currently share one workspace.

## Weather monitoring

Weather endpoints require a valid session and call Open-Meteo from Express; the browser does not call the provider directly. The service caches successful searches and forecast responses for about ten minutes and makes no database writes.

| Method | Route | Purpose |
|---|---|---|
| GET | `/weather/search?name=Hyderabad%2C%20Telangana` | Search locations; returns `{results:[{id,name,admin1,country,countryCode,latitude,longitude,timezone}]}` |
| GET | `/weather/forecast?latitude=17.385&longitude=78.4867&name=Hyderabad&admin1=Telangana&country=India&countryCode=IN` | Returns `{source,location,latitude,longitude,timezone,retrievedAt,current,daily}`; `daily` has seven aligned date/value arrays including weather code, min/max temperature, rain probability, precipitation and ET₀. |

Forecast `current` values are provider model conditions for the selected location, not farm sensor measurements. Missing provider values remain null and are not filled with sample data.

## Health and estimates

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | API and MongoDB readiness |
| GET | `/ml/status` | FastAPI health and model-method status |
| POST | `/ml/shelf-life` | `{crop, harvested_at: YYYY-MM-DD, temperature_c?, humidity_pct?}` |
| POST | `/ml/spoilage-risk` | `{crop, temperature_c?, humidity_pct?, days_in_storage?}` |
| POST | `/ml/loss-estimate` | `{harvested_quantity, current_quantity, quantity_unit}` |
| POST | `/ai/explain` | JSON result object explained by the configured FastAPI provider |
| POST | `/ai/chat` | `{question, history?}`; returns a contextual assistant answer and evidence (authenticated) |

The estimate endpoints respond with their method, limitations/factors and labels. Risk score is not a probability. Shelf-life supports only tomato and is low confidence. Unsupported crops and invalid numeric ranges are rejected.

## CRUD resources

`/crops`, `/batches`, `/storage-observations`, `/loss-assessments`, `/price-records`, and `/predictions` support GET collection, POST, GET `/:id`, PUT `/:id`, and DELETE `/:id`. List responses are capped at 250 newest records. Loss quantity/percentage are calculated from reported quantities. See Zod schemas in `server/src/routes/resourceRoutes.js` for required fields.

Market price requests preserve blank optional minimum/maximum values as absent and validate `minPrice ≤ modalPrice ≤ maxPrice` whenever those bounds are supplied. All listed prices must include their explicit source unit; historical CSV values remain unverified and are not converted.

## Storage intelligence

`GET /storage-analytics?batchId=<id>&range=24h|7d|30d|all`; `GET|PUT|DELETE /storage-thresholds/:cropId`; simulator endpoints are demo-mode guarded and simulated observations are labeled.
