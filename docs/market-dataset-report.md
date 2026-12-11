# Tomato Market Dataset Collection and Preparation Report

**Prepared:** 2026-12-08<br>
**Target:** Tomato market prices in Telangana, including Bowenpally and other reporting markets.<br>
**Status:** Pipeline implemented; dataset collection is waiting on an official CSV download. No historical price rows have been created, substituted, or added to MongoDB.

## Source investigation

The official source is the Directorate of Marketing & Inspection (DMI), Ministry of Agriculture & Farmers Welfare, via the Open Government Data (OGD) Platform. The catalog says its current daily mandi-price resource is generated through AGMARKNET and includes daily wholesale minimum, maximum, and modal prices. The catalog lists both **Current Daily Price of Various Commodities from Various Markets (Mandi)** and **Variety-wise Daily Market Prices Data of Commodity** resources. The latter is the better candidate for historical variety-level fields. [OGD catalog](https://data.gov.in/catalog/current-daily-price-various-commodities-various-markets-mandi) · [Current daily resource](https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi) · [Variety-wise resource](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity)

The variety-wise resource is listed as daily granularity, has a CSV download control, and its landing-page metadata lists State, District, Market, Commodity, and Variety. The page reports file size as unavailable. Those resource details do **not** establish that the downloadable snapshot contains 3–5 years of history or confirm every price/date header in the export. We have not received or inspected the CSV itself, so its actual period, row count, price fields, and Telangana coverage remain unknown. [OGD variety-wise resource](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity)

The OGD API page for the current daily resource says its API does not exist and offers a **Request API** action. A direct request from this environment returned HTTP 403 for AGMARKNET's current API host; the OGD `DEMO_KEY` returned “Key not authorised.” These checks mean we could not collect data programmatically here. They do not prove that no API key or approved access path is available to the user. [OGD API status](https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070)

The current daily feed should be treated as a current snapshot unless the file proves otherwise. A historical resource or download is needed for the requested backfill. No API has been selected as a replacement, and no third-party dataset has been substituted. The AGMARKNET dataset is associated with the Government Open Data License - India; retain its attribution and verify the license displayed for the exact downloaded resource. [OGD API/license metadata](https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070) · [GODL-India](https://data.gov.in/government-open-data-license-india)

## What is implemented

The reproducible preparation script is [prepare_agmarknet_tomato.py](../scripts/prepare_agmarknet_tomato.py). It consumes an original CSV the user places in `data/raw/` and never writes to MongoDB.

After a source CSV is provided, the script will:

- retain the original file unchanged and write a normalized all-row copy, a Telangana Tomato subset, a quality-review file, and a JSON manifest to `data/processed/`;
- retain source text columns alongside normalized fields and source attribution;
- normalize dates to ISO `YYYY-MM-DD`, normalize Tomato/Tomatoes and Telangana spelling/case, and conservatively normalize Bowenpally whitespace/name variants;
- parse min/max/modal prices as numeric while retaining their raw string columns;
- flag missing or malformed fields, negative/zero prices, inconsistent price bands, unresolved units, exact duplicate rows, conflicting duplicate keys, and robust modal-price anomalies for review;
- preserve flagged rows and duplicates rather than silently deleting them;
- calculate the dataset period and record counts from the supplied file rather than guessing.

If the CSV has no unit column, the pipeline annotates the source convention as `INR/quintal` and records that assumption in its manifest. If it contains an unrecognized unit, rows get an `UNRESOLVED:` unit and a quality flag; prices are not converted. Review the source export before using the processed dataset for modeling.

The duplicate key is arrival date + state + district + market + commodity + variety + unit. If multiple entries with that key disagree on price, they are marked as conflicts and retained. The anomaly screen flags non-positive values and impossible price bands directly; the additional 10x/0.1x median rule is a review heuristic applied only to series groups with at least 10 nonzero modal prices. It does not remove or cap prices.

## Dataset suitability and coverage

| Check | Current result |
|---|---|
| Authentic source downloaded to `data/raw/` | No |
| Dataset period / historical span | Unknown until the exported file is inspected |
| Telangana Tomato record count | Unknown |
| Bowenpally record count | Unknown |
| Other Telangana markets available | Must be measured from the export |
| Price/date/variety header completeness | Must be checked against the actual CSV |
| Forecast readiness | Not assessable; no downloaded history is present |

Therefore, this step creates the preparation pipeline but does not create a processed dataset or claim that 3–5 years are available. Do not begin model training until the manifest reports the real period and per-market coverage. If the export contains only the latest daily snapshot, it is not sufficient for forecasting and a historical source must be requested from DMI/AGMARKNET or obtained through an explicitly approved official archive.

## Manual download required

1. Open the [official variety-wise OGD resource](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity).
2. Use its **Download** control and select the most complete historical CSV offered. If the portal asks you to sign in, create/use your data.gov.in account; do not place login credentials or API keys in this repository.
3. Before treating it as a historical archive, confirm the CSV contains multiple years and includes arrival date, state, district, market, commodity, variety, and min/max/modal price fields. If not, stop and request a historical export/API from the listed DMI Chief Data Officer; do not use current-only records as fabricated history.
4. Save the untouched downloaded file as `data/raw/agmarknet_variety_wise.csv` and note the actual download date.
5. From the repository root, run:

   ```powershell
   .\ml-service\.venv\Scripts\python.exe scripts\prepare_agmarknet_tomato.py --input data/raw/agmarknet_variety_wise.csv --download-date YYYY-MM-DD
   ```

6. Inspect the generated manifest and quality-review CSV. The generated files are not created until a real CSV is supplied.

If a data.gov.in API is enabled for this resource, use the API details page to obtain its authorized endpoint and key. The current daily resource API page currently says no API exists and offers “Request API”; do not use `DEMO_KEY`. Keep a real key in a local environment variable if OGD provisions one.

## Source fields expected by pipeline

The importer accepts common header variations for arrival date, state, district, market, commodity, variety, min price, max price, modal price, and optional price unit. It stops with a list of required missing columns rather than guessing a different field or fabricating values. Variety and unit may be absent in a source file; absent variety is retained as missing, and absent price unit uses the documented standard-unit assumption above.

## References

- [OGD catalog: Current daily mandi prices](https://data.gov.in/catalog/current-daily-price-various-commodities-various-markets-mandi)
- [OGD resource: Current daily mandi prices](https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi)
- [OGD resource: Variety-wise daily market prices](https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity)
- [OGD API details for current daily resource](https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070)
- [Government Open Data License - India](https://data.gov.in/government-open-data-license-india)
