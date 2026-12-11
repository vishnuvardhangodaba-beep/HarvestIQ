# HarvestIQ Data Dictionary

This dictionary reflects the current Mongoose model fields and observed API behavior. MongoDB collections are pluralized model names. Mongoose adds `createdAt` and `updatedAt` timestamps to all six models. Optional fields may be absent/null in stored documents.

## `crops`

| Field | Type | Meaning / notes |
|---|---|---|
| `name` | String | Required, unique crop name. |
| `category` | String | Optional crop category. |
| `varieties` | String[] | Optional list of varieties. |
| `recommendedStorage.temperatureMinC` | Number | Lower end of recommended storage temperature in Celsius. |
| `recommendedStorage.temperatureMaxC` | Number | Upper end of recommended storage temperature in Celsius. |
| `recommendedStorage.humidityMinPct` | Number | Lower end of relative humidity range, percent. |
| `recommendedStorage.humidityMaxPct` | Number | Upper end of relative humidity range, percent. |
| `recommendedStorage.source` | String | Source for storage guidance; should be populated and reviewed before recommendations are presented. |

## `batches`

| Field | Type | Meaning / notes |
|---|---|---|
| `crop` | ObjectId reference to `Crop` | Required crop link. |
| `variety` | String | Variety harvested. |
| `harvestedAt` | Date | Required harvest date/time. |
| `location.name` | String | Farm or harvest location name. |
| `location.district` | String | District. |
| `location.state` | String | State or province. |
| `location.country` | String | Country. |
| `quantity` | Number | Harvested quantity; positive at API validation. |
| `quantityUnit` | String | Required unit associated with quantity. |
| `maturityAtHarvest` | String | Maturity description at harvest. |
| `initialQuality` | String | Initial quality description. |
| `notes` | String | Optional batch notes. |

## `storageobservations`

| Field | Type | Meaning / notes |
|---|---|---|
| `batch` | ObjectId reference to `Batch` | Required batch link. |
| `observedAt` | Date | Required observation time. |
| `temperatureC` | Number | Storage temperature in Celsius. |
| `humidityPct` | Number | Relative humidity, constrained to 0–100 by API/model. |
| `co2Ppm` | Number | CO₂ concentration in parts per million; optional. |
| `lightLux` | Number | Light intensity in lux; optional. |
| `storageType` | String | Storage type/description. |
| `location.name` | String | Storage location name. |
| `location.district` | String | Storage location district. |
| `location.state` | String | Storage location state or province. |
| `notes` | String | Optional notes. |
| `source` | Enum String | `manual`, `sensor`, or `import`; defaults to `manual`. |

## `lossassessments`

| Field | Type | Meaning / notes |
|---|---|---|
| `batch` | ObjectId reference to `Batch` | Required batch link. |
| `recordedAt` | Date | Assessment date; model defaults to current time. |
| `startingQuantity` | Number | Original quantity for the assessment; must be positive in API validation. |
| `saleableQuantity` | Number | Optional saleable amount, used with starting quantity when spoiled quantity is not supplied. |
| `spoiledQuantity` | Number | Optional measured spoiled amount. |
| `rejectedQuantity` | Number | Optional rejected amount. |
| `lossQuantity` | Number | API-calculated loss amount. Uses `spoiledQuantity` when provided; otherwise starting quantity minus saleable quantity. |
| `lossPct` | Number | API-calculated loss percentage from `lossQuantity / startingQuantity * 100`, rounded to two decimal places. |
| `quantityUnit` | String | Required quantity unit. |
| `reason` | String | Optional assessment reason. |
| `source` | Enum String | `observed` or `estimated`; defaults to `observed`. This describes assessment provenance, not a model output. |

## `pricerecords`

| Field | Type | Meaning / notes |
|---|---|---|
| `crop` | ObjectId reference to `Crop` | Optional crop link. |
| `cropName` | String | Crop name copied from or associated with source data. |
| `market` | String | Required market/mandi name. |
| `region` | String | Market region. |
| `date` | Date | Required date for the reported price. |
| `minPrice` | Number | Minimum reported price. |
| `maxPrice` | Number | Maximum reported price. |
| `modalPrice` | Number | Required modal price. |
| `currency` | String | Currency code; defaults to `INR`. |
| `unit` | String | Required price unit, for example currency per kilogram or quintal. |
| `source` | String | Price data source. |
| `sourceRecordId` | String | Optional source-system identifier. |

Prices are only comparable when crop, market context, currency, and unit are aligned. Keep those dimensions when building a forecast series.

## `predictions`

| Field | Type | Meaning / notes |
|---|---|---|
| `batch` | ObjectId reference to `Batch` | Required batch link. |
| `feature` | Enum String | `shelfLife`, `spoilageRisk`, `marketPrice`, or `loss`. |
| `prediction` | Mixed | Result payload; the schema itself does not validate model correctness. |
| `unit` | String | Result unit if applicable. |
| `predictionType` | Enum String | `ml`, `rule`, `estimate`, or `calculation`. |
| `confidenceOrInterval` | Mixed | Optional uncertainty/confidence payload. |
| `modelName` | String | Model identifier for ML results. |
| `modelVersion` | String | Model/artifact version. |
| `inputSnapshot` | Mixed | Input values used to produce the result, for traceability. Avoid storing unnecessary personal or sensitive data. |
| `explanation` | String | Human-readable explanation/limitations. |

No prediction documents existed at audit time. A prediction record is metadata storage only; it is not evidence that an ML inference service or trained model exists.

## Audit snapshot (2026-12-08)

| Collection | Record count | Notable absent/null values |
|---|---:|---|
| `crops` | 1 | None among audited model fields |
| `batches` | 1 | `location.country`: 1 |
| `storageobservations` | 1 | `co2Ppm`: 1; `lightLux`: 1 |
| `lossassessments` | 1 | `saleableQuantity`: 1; `rejectedQuantity`: 1 |
| `pricerecords` | 1 | `crop` reference: 1; `sourceRecordId`: 1 |
| `predictions` | 0 | Not applicable |

The current price record uses one crop name, one market, one currency (`INR`), one unit (`₹/quintal`), and one date. Exact price amounts are omitted from documentation because the one-record dataset would make them a reproduction of the sole record. See [ML data readiness](ml-data-readiness.md) for readiness conclusions and next collection steps.
