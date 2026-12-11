"""Read-only audit of local CSV data for supervised labels and price-series readiness."""
from pathlib import Path
import json
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
LABEL_CANDIDATES = {"shelf_life": ("remaining_shelf_life", "shelf_life_days", "days_to_spoilage", "unmarketable_at"),
                    "spoilage": ("spoilage_label", "spoiled", "risk_label", "quality_label"),
                    "loss": ("loss_quantity", "loss_pct", "loss_percentage")}

def inspect(path: Path) -> dict:
    frame = pd.read_csv(path, dtype=str, keep_default_na=True)
    names = {str(c).strip().lower(): str(c) for c in frame.columns}
    date_col = next((names[x] for x in ("arrival_date", "date", "harvested_at") if x in names), None)
    dates = pd.to_datetime(frame[date_col], format="mixed", dayfirst=True, errors="coerce") if date_col else None
    market_col = names.get("market")
    modal = next((names[x] for x in ("modal_price", "modal_x0020_price", "modal price") if x in names), None)
    keys = [names[x] for x in ("state", "district", "market", "commodity", "arrival_date", "variety", "grade") if x in names]
    duplicates = conflicts = 0
    if keys:
        groups = frame.groupby(keys, dropna=False)[modal].nunique(dropna=False) if modal else frame.groupby(keys, dropna=False).size()
        sizes = frame.groupby(keys, dropna=False).size()
        duplicates = int((sizes > 1).sum())
        conflicts = int((groups > 1).sum()) if modal else 0
    labels = {name: next((names[c] for c in candidates if c in names), None) for name, candidates in LABEL_CANDIDATES.items()}
    prices = pd.to_numeric(frame[modal], errors="coerce") if modal else None
    result = {"file": str(path.relative_to(ROOT)), "rows": int(len(frame)), "columns": list(frame.columns),
              "label_columns_found": labels, "date_column": date_col,
              "date_min": None if dates is None or dates.dropna().empty else dates.min().date().isoformat(),
              "date_max": None if dates is None or dates.dropna().empty else dates.max().date().isoformat(),
              "invalid_dates": None if dates is None else int(dates.isna().sum()),
              "distinct_dates": None if dates is None else int(dates.nunique()),
              "markets": None if not market_col else int(frame[market_col].nunique()),
              "modal_price_unit_column": next((c for c in frame.columns if "unit" in c.lower()), None),
              "modal_price_missing": None if prices is None else int(prices.isna().sum()),
              "candidate_duplicate_keys": duplicates, "candidate_conflicting_keys": conflicts,
              "labelled_supervised_training_ready": any(labels.values())}
    if modal and market_col:
        selected = frame[frame[market_col].astype(str).str.casefold().str.contains("bowenpally", na=False)]
        result["bowenpally_rows"] = int(len(selected))
        result["bowenpally_distinct_dates"] = int(pd.to_datetime(selected[date_col], format="mixed", dayfirst=True, errors="coerce").nunique()) if date_col and not selected.empty else 0
    return result

if __name__ == "__main__":
    files = sorted((ROOT / "data").rglob("*.csv"))
    print(json.dumps([inspect(file) for file in files], indent=2, ensure_ascii=False))
