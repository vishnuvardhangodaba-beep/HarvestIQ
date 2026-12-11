# HarvestIQ ML Data Readiness Audit

**Audit date:** 2026-12-08 (Asia/Kolkata)<br>
**Database:** local MongoDB database `harvestiq`<br>
**Method:** read-only MongoDB counts and aggregations over the six application collections. No documents were edited or deleted. The report contains aggregate findings only; it does not reproduce document contents or exact prices.

## Summary

The database has a small, usable application smoke-test / initial-record footprint, but **no ML feature is ready for model training**. Market-price forecasting is the clearest first candidate once more historical prices are imported or recorded. Storage observations and one measured loss assessment share a batch, which establishes a useful schema link, but one paired batch cannot support a supervised spoilage model. Shelf-life prediction needs a measured time-to-unmarketable or remaining-life target that is not currently represented.

| Collection | Records | Date coverage of primary date field | Missing/null fields found |
|---|---:|---|---|
| `crops` | 1 | `createdAt`: 2026-12-08 | None among audited schema fields |
| `batches` | 1 | `harvestedAt`: 2026-12-08 | `location.country`: 1 |
| `storageobservations` | 1 | `observedAt`: 2026-12-07 UTC (2026-12-08 local) | `co2Ppm`: 1; `lightLux`: 1 |
| `lossassessments` | 1 | `recordedAt`: 2026-12-08 | `saleableQuantity`: 1; `rejectedQuantity`: 1 |
| `pricerecords` | 1 | `date`: 2026-12-08 | `crop` reference: 1; `sourceRecordId`: 1 |
| `predictions` | 0 | No dates | Not applicable; no records |

Missing/null counts are counts of documents where a field was absent or null. Empty strings were checked separately; none were found for the audited fields. Schema-optional values are reported as missing all the same, because they may still affect feature availability.

## Collection findings

### Crops

- **Count:** 1.
- **Available fields:** name, category, varieties, recommended storage temperature/humidity bounds and source, plus timestamps.
- **Missing/null:** none among audited fields. This only describes the present record; it does not establish that the storage guidance is scientifically sourced or ML training data.
- **ML use:** useful as a crop reference and for joining batch records. It is not a labeled prediction dataset.

### Harvest batches

- **Count:** 1.
- **Harvest date range:** 2026-12-08.
- **Available fields:** crop reference, variety, harvested date, location, quantity/unit, maturity at harvest, initial quality, notes, timestamps.
- **Missing/null:** `location.country` in 1 record. Other audited fields were populated.
- **ML use:** useful entity for joining storage and outcome records. A single batch provides no training scale or holdout validation.

### Storage observations

- **Count:** 1.
- **Observation date range:** 2026-12-07 UTC to 2026-12-07 UTC (local date 2026-12-08).
- **Available fields:** batch, observed time, temperature, humidity, CO₂, light, storage type, location, notes, source.
- **Missing/null:** `co2Ppm` and `lightLux`, each in 1 record. Temperature and humidity are available in the record.
- **Linkage:** the observation references an existing batch. The batch also has a loss assessment recorded after the observation. Across current data, 1 batch has both storage and loss data.
- **ML use:** a single point is not a storage history. It cannot represent the cumulative conditions leading to deterioration.

### Loss assessments

- **Count:** 1.
- **Assessment date range:** 2026-12-08.
- **Available fields:** batch, recorded date, starting quantity, spoiled quantity, calculated loss quantity/percentage, unit, reason, and source. The present assessment source is `observed`.
- **Missing/null:** `saleableQuantity` and `rejectedQuantity`, each in 1 record. These are optional in the schema; `spoiledQuantity` is present.
- **Linkage:** the assessment references an existing batch. The one batch with an assessment is the same one with the storage observation, with the assessment after the observation.
- **ML use:** this is one outcome observation, not enough to train or evaluate a model. There is no explicit spoilage onset timestamp or repeated quality score.

### Market price records

- **Count / historical records:** 1 price record.
- **Crop and market:** Tomato at Bowenpally Market (one observed crop/market series).
- **Date coverage:** 2026-12-08 only; one distinct year and one day of history.
- **Prices:** `minPrice`, `maxPrice`, and `modalPrice` are all populated and numeric in 1 of 1 records. Exact amounts are intentionally not reproduced: with one record, any reported range would reveal that individual record.
- **Currency and unit:** one observed currency (`INR`) and one unit (`₹/quintal`). There is no within-series variation to test; one record cannot establish broader consistency.
- **Missing/null:** `crop` ObjectId reference and `sourceRecordId` are absent/null in 1 record. `cropName` is present and resolves the series name.
- **Forecast readiness:** insufficient. One date cannot support a time-based train/test split, a seasonal baseline, or any meaningful error estimate. No historical market series has been ingested in the project.

For a first credible seasonal forecast, collect consistent dated observations for each crop-market-unit series across multiple seasonal cycles. As a planning target, 2–3 years of daily or market-day observations is preferable; exact data needs depend on market reporting frequency and the forecasting horizon. Preserve missing-market days rather than filling them as if they were real prices.

### Prediction records

- **Count:** 0.
- **Date coverage:** none.
- **Missing/null:** not applicable because the collection has no documents.
- **ML use:** there are no saved predictions or model provenance to evaluate. Existing prediction schema fields do not constitute an implemented model.

## Model readiness assessment

| Feature | Readiness | Reason |
|---|---|---|
| Market price forecasting | **Best first feature, but not ready to train** | One Tomato/Bowenpally Market record on one date. No history for a chronological split or baseline comparison. |
| Spoilage-risk classification | **Needs substantially more data** | One storage observation and one observed loss assessment linked to one batch. No scale, repeated sensor sequence, or reliable positive/negative labels. |
| Shelf-life prediction | **Target data needed** | No explicit remaining shelf life, days-to-spoilage, or unmarketable-date label. One observation/outcome pair does not create a shelf-life target. |
| Storage recommendations | **Can be implemented as sourced rules, not ML** | Crop schema has recommended ranges and a source field. Populate and verify that reference guidance before presenting recommendations. |
| Loss calculation | **Already supported as a deterministic calculation** | The application calculates loss metrics from entered quantities. This is not a forecast or trained model. |

## Data to collect next

1. **Market history:** acquire/import market-day prices for selected crops and markets, retaining date, crop, market, region, min/max/modal values, currency, unit, source, and source record identifier. Avoid mixing units or markets in a series.
2. **Storage histories:** record repeated temperature and humidity observations per batch at a known cadence, with sensor/manual source and consistent units. CO₂/light are optional, but record missingness explicitly if they are model inputs.
3. **Spoilage outcomes:** for each batch, record a consistent quality/spoilage label and the assessment method/date. For spoilage-time modeling, capture when produce first becomes unmarketable, not only a later quantity total.
4. **Shelf-life targets:** capture harvest maturity, storage history, and a measured time-to-unmarketable or remaining-life value under known conditions. Define the endpoint before collecting training data.
5. **Join integrity:** retain stable batch and crop IDs and ensure storage readings and outcome labels refer to the same batch. Store timezone and measurement units consistently.

## Audit limitations

- This audit describes records present at the time of the read-only aggregation; records may change after the audit date.
- The report measures schema-level missing/null values and basic date/price coverage. It does not verify scientific measurement methods, market source accuracy, sensor calibration, duplicate semantic records, or licenses for any external dataset.
- One-row values are not included to avoid reproducing potentially sensitive record contents.
