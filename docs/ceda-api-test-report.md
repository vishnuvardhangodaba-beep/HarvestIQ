# CEDA Agri Market API test report

**Checked:** 2026-12-08<br>
**Status:** Documentation verified; protected data request not run because no CEDA bearer token was available.

## Summary

CEDA publishes a versioned Agmarknet API at `https://api.ceda.ashoka.edu.in/v1`. Its OpenAPI documentation requires HTTP Bearer authentication for every listed endpoint. The documented security scheme is a JWT bearer token, and endpoint responses explicitly include `401 Unauthorized (invalid or missing API token)`. No token was supplied, and the documentation does not describe a token-issuance endpoint or a public unauthenticated access path.

Following the instruction not to guess credentials or parameters when required information is missing, no protected API calls were made. Therefore, no sample was downloaded, no response date range or record count was observed, and no date gaps or API errors beyond the documentation's listed responses can be reported. No file was created in `data/raw/ceda_test/`.

## Documented endpoints and request contract

API base URL: `https://api.ceda.ashoka.edu.in/v1`

| Purpose | Method and endpoint | Documented request |
|---|---|---|
| Commodities | `GET /agmarknet/commodities` | No parameters declared. A successful response contains `commodities`, each with integer `id` and string `name`. |
| States and districts | `GET /agmarknet/geographies` | No request parameters declared in the OpenAPI schema. The response contains `geographies` with `state_id`, `state_name`, and nested `district_id`/`district_name`. The documented 400 response mentions a missing/invalid `commodity_id`, despite the schema declaring no parameter; clarify this inconsistency with CEDA before relying on it. |
| Markets | `POST /agmarknet/markets` | JSON body requires integer `commodity_id`, `state_id`, `district_id`, and `indicator` (`price` or `quantity`). Successful data items include census state/district IDs, `market_id`, and `market_name`. |
| Historical prices | `POST /agmarknet/prices` | JSON body requires integer `commodity_id`, integer `state_id`, ISO date strings `from_date` and `to_date`. Optional `district_id` and `market_id` are arrays of integer IDs. Omitting district/market filters returns higher-level data; supplying them narrows the request to district/market data. A successful price item documents `date`, commodity/state/district/market IDs, and numeric `min_price`, `max_price`, `modal_price`. |

All four endpoint definitions have the OpenAPI security requirement `bearerAuth` (HTTP Bearer, format JWT). The request header is therefore `Authorization: Bearer <CEDA-issued-token>`. The docs provide no query or body parameters to obtain the token.

## Telangana Tomato availability and coverage

- The API supports commodity, geography, market, and date-filtered price retrieval in principle. Actual Telangana Tomato availability, IDs, and market names were **not verified**, because doing so requires authenticated metadata requests.
- The CEDA Data Portal describes the Agri-Market tool as covering over 300 commodities and 2,700+ mandis, spanning 2000 to present and updated monthly. Its data notes separately describe Ministry of Agriculture and Farmers Welfare daily market data as available since 2001, with CEDA portal series aggregated monthly at national, state, and district levels. These are portal-level coverage statements, not proof of the API's market-level daily availability for Telangana Tomato.
- The API response schema represents price `date` as a calendar date and prices as numbers. It does **not** document a price unit or currency. The unit and actual observation frequency must be confirmed from an authenticated response or CEDA methodology before normalizing prices.

## Test request and results

| Item | Result |
|---|---|
| Intended request | Telangana Tomato prices for one calendar month, using IDs returned by the documented commodity/geography/market endpoints |
| Request parameters sent | None; protected API request was not made |
| Date window returned | None |
| Record count | None |
| Response columns | Not observed; documented price response fields are listed above |
| Price unit/currency | Not specified by API schema; not observed |
| Source attribution | CEDA states the Agri-Market data comes from the Ministry of Agriculture and Farmers Welfare; original data is accessible via AGMARKNET |
| Missing dates | Not assessed; no response received |
| API errors observed | None; no protected endpoint call was attempted. Documentation lists 401 for absent/invalid token and 429 for rate limiting. |
| Sample file | Not created; `data/raw/ceda_test/` remains absent/unmodified |

## Next step required

Obtain an API Bearer/JWT token from CEDA through its official API access/contact process, then provide the token through a secure local secret mechanism (for example, a temporary environment variable) without committing it or placing it in this report. Also ask CEDA to clarify the `/geographies` `commodity_id` inconsistency and confirm the API's price unit and market-level date coverage. With that access information, the one-month Telangana Tomato request can be made using only documented IDs and fields, and the sample can be saved separately under `data/raw/ceda_test/`.

## Sources

- [CEDA API documentation (Swagger UI)](https://api.ceda.ashoka.edu.in/documentation/)
- [CEDA Data Portal and Agri-Market data notes](https://ceda.ashoka.edu.in/data-portal/)
- [CEDA Agri-Market portal](https://agmarknet.ceda.ashoka.edu.in/)
