# Data quality status

No dataset cleaning or deletion was performed during the current integration. Refer to `historical-dataset-validation-report.md`, `market-dataset-audit.md`, `data-quality-issue-register.md`, and `downloaded-market-dataset-inspection.md` for detailed provenance and row-level findings.

Key constraints: the historical tomato export contains 7,258 records across 2021-01-01 to 2026-12-07 but its price unit is unverified, four duplicate candidate keys have conflicting values, and 255 modal prices were flagged for review. The separate AGMARKNET snapshot has only one date. Resolve unit and duplicate conflicts with the source owner and preserve all original rows before any modeling. No reliable forecast metric should be reported from these data as-is.
