# Official AGMARKNET market data source review

**Reviewed:** 2026-12-08<br>
**Resource:** [Variety-wise Daily Market Prices Data of Commodity](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity)<br>
**Resource ID (from official API schema):** `35985678-0d79-46b4-9ed6-6f13308a1d24`

## Findings at a glance

- The resource is published on data.gov.in by the Ministry of Agriculture and Farmers Welfare, Department of Agriculture and Farmers Welfare, Directorate of Marketing and Inspection (DMI).
- Its official API schema is available. It documents a GET endpoint, an API key requirement, an arrival-date filter, and offset/limit pagination.
- The resource/API schema does **not** document a historical start/end date range, retention duration, nor a guaranteed archive. The API title says “Variety-wise Daily Market Prices”, while the resource page links it to a catalog/webservice described as “Current daily price”. Therefore, multi-year historical availability remains unverified.
- The exact next step is to create a personal data.gov.in API key and confirm with DMI/data.gov.in whether this resource retains historical arrival-date rows. Then test one old date with that key before collecting a range.

## Resource metadata and license

The resource page identifies the title as **Variety-wise Daily Market Prices Data of Commodity**, daily granularity, and lists the Ministry of Agriculture and Farmers Welfare, Department of Agriculture and Farmers Welfare, and Directorate of Marketing and Inspection (DMI) as its ministry/department. Its visible metadata gives publication date 02/06/2024 and last-updated date 02/12/2026. The associated official API schema identifies the same resource title and specifies **Government Open Data License – India (GODL-India)**, linking to the license terms.

The API schema is the resource-specific license evidence reviewed here. GODL-India requires attribution to the provider, source and license, and includes exclusions. Preserve attribution and the source URL with any eventual dataset.

## API contract (from official Swagger schema)

**Base host:** `https://api.data.gov.in`<br>
**Method and path:** `GET /resource/35985678-0d79-46b4-9ed6-6f13308a1d24`<br>
**Full endpoint:** `https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24`

| Query parameter | Required? | Documented behavior |
|---|---:|---|
| `api-key` | Yes | Personal API key. The Swagger page describes a sample key limited to 10 rows per request and directs users to log in and use “My Account” to obtain their own key. No sample key was used. |
| `format` | Yes | Output format: `json`, `xml`, or `csv`; default is documented as JSON. |
| `offset` | No | Number of records to skip; pagination offset, minimum 0. |
| `limit` | No | Maximum number of rows to return; API schema documents maximum 1000. |
| `filters[State]` | No | Exact filter for `State`. |
| `filters[District]` | No | Exact filter for `District`. |
| `filters[Commodity]` | No | Exact filter for `Commodity`. |
| `filters[Arrival_Date]` | No | Exact filter for `Arrival Date`; parameter type is string. The schema does not document date formatting or range operators. |

The response schema does not document `filters[Market]`, `filters[Variety]`, or `filters[Grade]` as query parameters, although the resource is described as variety-wise and its page lists market and variety among the fields. Do not assume those filters work unless verified by the publisher or an authorized API response. A safe documented approach is to filter by state/commodity/date at the API and then apply market/variety filtering to returned records if they are present in the response.

Swagger lists HTTP 200, 400, and 403 responses. No request for data was made in this review, so those responses were not tested.

## Authentication and registration

Authentication is an API key passed as the `api-key` query parameter; this is not the CEDA JWT flow. The official resource schema says a personal key is obtained by logging into data.gov.in and opening **My Account**. The official portal help lists API key generation and API access among registered-user features and instructs users to log in with their username/email and password.

The API schema and help page reviewed do not state that Aadhaar verification is required to obtain or use a key. They also do not guarantee that no additional account verification can be requested during registration. Use only the portal’s own registration/login and key-generation flow; do not use third-party keys or credentials.

## Historical date behavior

The API documents a `filters[Arrival_Date]` string parameter. It does **not** expose documented `from_date`/`to_date` parameters, a range operator, or a historical retention period. The schema describes this as a filter but does not define whether it is exact-match-only or how date values must be formatted. Therefore:

- One can formulate a documented query with an arrival-date filter value.
- If that filter is exact-match, a multi-date collection would require repeating the query for each date (and paginating each result if necessary). Confirm filter semantics and date formatting with the publisher or a small authorized request first.
- It is **not verified** that old dates are retained or queryable. “Daily granularity” alone does not prove a historical archive. The linked catalog/webservice metadata uses “Current daily price” wording, which makes retention especially important to confirm.
- The API schema does not state the required date string format. Do not assume `YYYY-MM-DD` or `DD/MM/YYYY` until confirmed from official instructions or an authorized response.

## Exact steps for Telangana Tomato across multiple dates

1. Register or sign in at [data.gov.in](https://www.data.gov.in/) using the portal’s official flow.
2. In **My Account**, generate a personal API key. Keep it private and out of Git and project documentation.
3. Before bulk retrieval, contact the DMI Chief Data Officer shown on the resource page or data.gov.in support. Ask them to confirm:
   - whether resource ID `35985678-0d79-46b4-9ed6-6f13308a1d24` retains historical rows beyond the current daily feed;
   - the earliest/latest available `Arrival_Date` and the accepted date format;
   - whether filters for `Market`, `Variety`, and `Grade` are supported despite their absence from the published Swagger parameters.
4. Once confirmed, call the documented endpoint with `format=json`, `filters[State]=Telangana`, `filters[Commodity]=Tomato`, and a `filters[Arrival_Date]` value. Use the exact date syntax and matching semantics confirmed by the portal; if the filter matches one date at a time, repeat it once per date. Set `limit` no higher than 1000 and increment `offset` by the number of rows returned until the page is exhausted.
5. Repeat for each date in the requested period. Preserve the raw responses and request metadata. If market names are returned as fields but cannot be filtered server-side, select the required Telangana market records locally without discarding other source rows from the raw response.
6. Validate that each response actually contains the requested state, commodity and date, record the number of rows and gaps, and stop if the API returns an authorization or validation error.

Illustrative URL shape only (not executed; date format is intentionally a placeholder):

```text
https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24?api-key=<PERSONAL_KEY>&format=json&limit=1000&offset=0&filters%5BState%5D=Telangana&filters%5BCommodity%5D=Tomato&filters%5BArrival_Date%5D=<DATE_CONFIRMED_BY_PORTAL>
```

## Verification boundary

This review inspected official resource metadata, the official Swagger definition and portal help/license information. It did not send a data request, use an API key, download records, or test whether a historical date returns rows. Historical retention, date encoding, and undocumented market/variety/grade filters remain open questions.

## Sources

- [Official resource metadata](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity)
- [Official API schema / endpoint details](https://data.gov.in/backend/dataapi/v1/swagger/35985678-0d79-46b4-9ed6-6f13308a1d24)
- [Official API page](https://data.gov.in/apis/35985678-0d79-46b4-9ed6-6f13308a1d24)
- [Official data.gov.in Help](https://data.gov.in/help)
- [GODL-India terms](https://data.gov.in/government-open-data-license-india)
