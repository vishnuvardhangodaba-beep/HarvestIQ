# Alternative Historical Market-Price Data Review

**Reviewed:** 2026-12-08<br>
**Scope:** Source provenance, reuse terms, market/date/unit coverage, and access. No dataset files were downloaded or inspected.

## Executive summary

| Source | Provenance and coverage stated by source | Reuse status | Access result | Assessment |
|---|---|---|---|---|
| Hugging Face mirror | Card says AGMARKNET / Ministry of Agriculture and Farmers Welfare is original source; compiler credited as Manas Khandelwal. It reports 2001–2026, 26 yearly Parquet files, about 75.96M rows, fields including state, district, market, commodity and arrival date. | Hugging Face metadata says `other`; README asserts the original data is under GODL-India but does not identify a separate license for the transformed compilation. Exact mirror's reuse rights are not clearly established. | Dataset page and individual file links are public; a headers-only check of the 2021 Parquet URL returned HTTP 200 (about 42.2 MB). No file was downloaded. | Useful technical lead, but do not use as a legally cleared source until the compiler/uploader clarifies the file-level license. |
| NABARD/IISc research report and linked curated data | Report identifies AGMARKNET as source and describes curated mandi-level price and arrival data for 2008–2022. It lists Tomato among all-India imputed crops. | The report disclaimer allows research/academic use only with due permission and acknowledgement, and prohibits commercial use; no separate dataset license is provided. | Report PDF is accessible. The two cited SharePoint folder links for source/curated data returned HTTP 404 in unauthenticated checks. No files were downloaded. | Strongest historical coverage lead, but not yet a usable or legally cleared file. Request a working copy and written reuse terms. |

## Source 1: Hugging Face dataset

### Publisher and original source

The repository is hosted under the Hugging Face account `DHIVAKARNAIDUSUNKARI`. Its dataset card credits **Manas Khandelwal** with compiling *Daily Market Prices of Commodity India (2001–2026)* and links to a Kaggle dataset and DOI. It states that the original provider is **AGMARKNET, Ministry of Agriculture and Farmers Welfare, Government of India**, and names data.gov.in's “Variety-wise Daily Market Prices Data of Commodity” as the original source. This distinguishes the government data publisher from the compiler and the Hugging Face mirror/uploader.

### License and attribution

Hugging Face's dataset metadata labels the license **`other`**. The README says the original source data is under Government Open Data License – India (GODL-India) and says attribution to the original providers is retained. That claim is useful provenance, but it does not by itself establish the license of the compiler's cleaned, processed, and yearly Parquet compilation. The repository does not expose a clear standard license identifier for that derivative product. Therefore, reuse rights for this exact mirror remain **unverified**.

If the original government records are used directly under GODL-India, preserve the provider, source/resource, license name and license URL in attribution. Do not imply government endorsement. Verify that the data.gov.in resource itself carries the license and retain provenance for each downloaded extract.

### Availability and fields

The card reports about **75.96 million** rows, **853 MB** total, **26 yearly Parquet files**, and period **2001–2026**. It lists columns `State`, `District`, `Market`, `Commodity`, `Variety`, `Grade`, `Arrival_Date`, `Min_Price`, `Max_Price`, `Modal_Price`, and `Commodity_Code`; the displayed schema identifies `Arrival_Date` as a date and price fields as numeric. The per-year files are downloadable from the public repository. The 2021 file link responded successfully to a HEAD request, but contents were not fetched or inspected.

The card claims all available Indian states/markets and all commodities; it contains state, market, commodity and daily-date dimensions. This suggests the schema can represent Telangana Tomato by market and day, but the actual presence/count of Telangana Tomato rows was **not verified**. The card does not state the price unit. Do not assume a unit from numeric scale alone; obtain the unit from the source documentation or verify against an official source before analysis.

## Source 2: NABARD research report and IISc curated data

### Provenance and coverage

The NABARD-hosted 2024 report is *Enabling Farmers with Game Theory and Artificial Intelligence Based Services*, prepared by the Indian Institute of Science, Bengaluru for a NABARD research study. Its Agmarknet section names `agmarknet.gov.in` as the source and says Python scripts were used to download price and arrival data.

For the curated files, the report states:

- Period: **2008–2022**.
- Format: **Excel and CSV**.
- Granularity: **mandi/market level**.
- Tomato is included in the all-India series that was spline-imputed (along with Brinjal, Onion, Potato and Wheat).
- Price data fields include date, state, district, mandi, crop/variety, arrival quantity, minimum, maximum and modal prices.
- The report describes original AGMARKNET prices as **rupees per quintal** and arrivals as tonnes.

The report separately explains that prices had missing data and outliers, and that cubic spline and linear interpolation were applied in curated series. Such imputed values must be kept distinguishable from original reported observations. **Telangana-specific Tomato coverage: NOT VERIFIED.** “All India Tomato” and mandi-level granularity make Telangana coverage plausible, but the report does not explicitly confirm Telangana mandis or daily rows, and the linked files could not be accessed.

**Original non-imputed dataset availability: NOT VERIFIED.** The report describes downloaded source price/arrival CSVs and a separate curated/imputed output, but the source CSV link returned HTTP 404 during this review.

### License and access

The report says its curated datasets would be available for public access and research use, but its disclaimer states that the contents may be used for research and academic purposes **only with due permission and acknowledgement**, and must not be used for commercial purposes. This is a verified usage condition in the report, not an open data license. I found no separate license specifying reuse rights for the curated/imputed data files. The AGMARKNET source may have its own open-data terms, but those do not, by themselves, settle rights for the research team’s curated/imputed files. Obtain explicit written usage permission and acknowledge the report/research team before use; do not use the report contents or files commercially.

The NABARD PDF is accessible. It points to a SharePoint folder for the curated data and another for downloaded price/arrival files. Unauthenticated HEAD and page requests to both cited folder URLs returned **HTTP 404** during this review. This does not establish whether the folders were removed, links expired, or access is otherwise restricted; I did not attempt to bypass access controls.

## Recommendation for academic use

**Safest licensing basis:** use the original data.gov.in/AGMARKNET records directly when the resource carries GODL-India, and retain the resource page, download date, source attribution and license. This is preferable to relying on a third-party mirror whose derivative-data license is labeled only `other`.

**Best historical lead:** the NABARD/IISc 2008–2022 curated dataset is promising for the intended period and commodity, but it is not currently cleared for reuse: the cited files were not accessible in this check and the report gives no dataset-specific license. If obtaining an existing historical file is essential, request it directly from the IISc report/data team with written reuse terms and confirmation of Telangana Tomato market coverage and imputation flags. Do not treat the report's “public access” statement as a license.

## Recommended next step

Request from the IISc research team (1) access to the curated 2008–2022 files via a working link, (2) confirmation of Telangana Tomato market coverage, (3) the original non-imputed files with observed/imputed status distinguished, and (4) written usage permission and acknowledgement requirements for academic use. The report prohibits commercial use. If written permission is not granted, do not use the report’s curated files; use official GODL-India data.gov.in records only after confirming historical availability with DMI.

## Sources

- [Hugging Face dataset card and files](https://huggingface.co/datasets/DHIVAKARNAIDUSUNKARI/mandi-india-daily-prices-2001-2026)
- [2021 Parquet file URL (availability checked by headers only)](https://huggingface.co/datasets/DHIVAKARNAIDUSUNKARI/mandi-india-daily-prices-2001-2026/resolve/main/data/mandi_daily_by_year/mandi_daily_2021.parquet)
- [NABARD-hosted research report](https://www.nabard.org/Hindi/auth/writereaddata/tender/0402254006NRS%2045_Enabling%20Farmers%20with%20Game%20Theory%20%26%20AI%20Based%20Services%201.pdf)
- [AGMARKNET source portal](https://agmarknet.gov.in/)
- [data.gov.in GODL-India terms](https://data.gov.in/government-open-data-license-india)
