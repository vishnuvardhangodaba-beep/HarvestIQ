"""Prepare a manually downloaded official AGMARKNET/OGD CSV; never invent rows."""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import date, datetime, timezone
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
PROCESSED_DIR = ROOT / "data" / "processed"
SOURCE_URL = "https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity"
LICENSE = "Government Open Data License - India (GODL-India)"
LICENSE_URL = "https://data.gov.in/government-open-data-license-india"

ALIASES = {
    "arrival_date": ["arrival_date", "arrival date", "date", "reported date"],
    "state": ["state", "state name", "state_name"],
    "district": ["district", "district name", "district_name"],
    "market": ["market", "market name", "market_name", "mandi"],
    "commodity": ["commodity", "commodity name", "commodity_name", "crop"],
    "variety": ["variety", "variety name", "variety_name"],
    "min_price": ["min_price", "min price", "minimum price", "minimum_price"],
    "max_price": ["max_price", "max price", "maximum price", "maximum_price"],
    "modal_price": ["modal_price", "modal price", "modal"],
    "price_unit": ["price_unit", "price unit", "unit"],
}


def normalized_header(value: object) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", str(value).lower())).strip()


def read_source(path: Path) -> pd.DataFrame:
    # Read all values as strings to preserve the source representation.
    try:
        return pd.read_csv(path, dtype=str, keep_default_na=False, sep=None, engine="python", encoding="utf-8-sig")
    except UnicodeDecodeError:
        return pd.read_csv(path, dtype=str, keep_default_na=False, sep=None, engine="python", encoding="latin-1")


def find_columns(frame: pd.DataFrame) -> dict[str, str]:
    lookup = {normalized_header(col): col for col in frame.columns}
    mapping: dict[str, str] = {}
    for field, names in ALIASES.items():
        for alias in names:
            if normalized_header(alias) in lookup:
                mapping[field] = lookup[normalized_header(alias)]
                break
    required = ["arrival_date", "state", "district", "market", "commodity", "min_price", "max_price", "modal_price"]
    missing = [name for name in required if name not in mapping]
    if missing:
        raise ValueError(f"CSV is missing required columns: {', '.join(missing)}. Found: {', '.join(map(str, frame.columns))}")
    return mapping


def clean_text(series: pd.Series) -> pd.Series:
    return series.astype("string").str.replace(r"\s+", " ", regex=True).str.strip().replace("", pd.NA)


def parse_price(series: pd.Series) -> pd.Series:
    text = series.astype("string").str.strip().str.replace(",", "", regex=False)
    text = text.str.replace(r"^(?:₹|Rs\.?|INR)\s*", "", regex=True, flags=re.IGNORECASE)
    return pd.to_numeric(text, errors="coerce")


def normalize_unit(raw: pd.Series | None, n: int, index: pd.Index | None = None) -> pd.Series:
    if raw is None:
        return pd.Series(["UNVERIFIED"] * n, index=index, dtype="string")
    values = clean_text(raw)
    result = []
    for value in values:
        if pd.isna(value):
            result.append("UNVERIFIED")
            continue
        token = re.sub(r"\s+", "", str(value).lower()).replace("₹", "inr").replace("rs.", "inr").replace("rs", "inr")
        if token in {"inr/quintal", "inr/qtl", "inr/q", "rupees/quintal", "rs/quintal", "rs/qtl", "rs/q"}:
            result.append("INR/quintal")
        elif token in {"inr/kg", "rupees/kg", "rs/kg"}:
            result.append("INR/kg")
        else:
            result.append(f"UNRESOLVED:{value}")
    return pd.Series(result, index=values.index, dtype="string")


def prepare(frame: pd.DataFrame, mapping: dict[str, str], source_file: str, download_date: str, source_url: str) -> pd.DataFrame:
    out = pd.DataFrame(index=frame.index)
    for field in ["state", "district", "market", "commodity", "variety"]:
        if field in mapping:
            out[f"{field}_source"] = clean_text(frame[mapping[field]])
        elif field == "variety":
            out["variety_source"] = pd.Series([pd.NA] * len(frame), index=frame.index, dtype="string")
        out[field] = out[f"{field}_source"].copy() if f"{field}_source" in out else pd.Series([pd.NA] * len(frame), index=frame.index, dtype="string")

    # Commodity and state labels are normalized for filtering; market labels stay exact
    # until an evidence-backed market-ID crosswalk is available.
    out["state"] = out["state"].map(lambda x: "Telangana" if isinstance(x, str) and x.casefold() == "telangana" else x)
    out["commodity"] = out["commodity"].map(lambda x: "Tomato" if isinstance(x, str) and x.casefold() in {"tomato", "tomatoes"} else x)

    out["arrival_date_source"] = frame[mapping["arrival_date"]].astype("string").str.strip()
    out["arrival_date"] = pd.to_datetime(out["arrival_date_source"], errors="coerce", dayfirst=True, format="mixed").dt.strftime("%Y-%m-%d")
    out["arrival_date"] = out["arrival_date"].astype("string").replace("NaT", pd.NA)
    for field in ["min_price", "max_price", "modal_price"]:
        out[f"{field}_source"] = frame[mapping[field]].astype("string").str.strip()
        out[field] = parse_price(frame[mapping[field]])
    out["price_unit_source"] = frame[mapping["price_unit"]].astype("string").str.strip() if "price_unit" in mapping else pd.NA
    out["price_unit"] = normalize_unit(frame[mapping["price_unit"]] if "price_unit" in mapping else None, len(frame), frame.index)
    out["source_file"] = source_file
    out["source_url"] = source_url
    out["license"] = LICENSE
    out["download_date"] = download_date

    out["quality_flags"] = ""
    def flag(mask: pd.Series, label: str) -> None:
        out.loc[mask.fillna(False), "quality_flags"] = out.loc[mask.fillna(False), "quality_flags"].map(lambda old: ";".join(x for x in [old, label] if x))

    flag(out["arrival_date"].isna(), "invalid_or_missing_date")
    for field in ["state", "district", "market", "commodity"]:
        flag(out[field].isna(), f"missing_{field}")
    for field in ["min_price", "max_price", "modal_price"]:
        flag(out[field].isna(), f"missing_or_non_numeric_{field}")
        flag(out[field].lt(0), f"negative_{field}")
    flag(out["price_unit"].str.startswith("UNRESOLVED", na=False), "unresolved_price_unit")
    flag(out["price_unit"].eq("UNVERIFIED"), "price_unit_unverified")
    flag(out["min_price"].gt(out["max_price"]), "min_greater_than_max")
    flag(out["modal_price"].lt(out["min_price"]) | out["modal_price"].gt(out["max_price"]), "modal_outside_min_max")
    flag(out[["min_price", "max_price", "modal_price"]].eq(0).any(axis=1), "zero_price")

    # Robust ratio screen is a review flag only; no value is removed or changed.
    valid_modal = out["modal_price"].gt(0)
    group_cols = ["state", "district", "market", "commodity", "variety"]
    medians = out.loc[valid_modal].groupby(group_cols, dropna=False)["modal_price"].transform("median")
    grouped = out.loc[valid_modal, group_cols].copy()
    grouped["median_modal"] = medians
    grouped["group_size"] = out.loc[valid_modal].groupby(group_cols, dropna=False)["modal_price"].transform("size")
    ratio = out.loc[valid_modal, "modal_price"].div(grouped["median_modal"].replace(0, pd.NA))
    suspicious = pd.Series(False, index=out.index)
    suspicious.loc[valid_modal] = grouped["group_size"].ge(10) & (ratio.lt(0.1) | ratio.gt(10))
    flag(suspicious, "modal_price_outlier_vs_group_median_review")
    out["is_suspicious"] = out["quality_flags"].ne("")

    # Preserve duplicate rows, but flag exact duplicate keys and conflicting duplicate-key prices.
    key = ["arrival_date", "state", "district", "market", "commodity", "variety", "price_unit"]
    price_key = key + ["min_price", "max_price", "modal_price"]
    out["exact_duplicate"] = out.duplicated(price_key, keep=False)
    conflicts = out.groupby(key, dropna=False)[["min_price", "max_price", "modal_price"]].transform("nunique").gt(1).any(axis=1)
    out["duplicate_key_conflict"] = out.duplicated(key, keep=False) & conflicts
    flag(out["exact_duplicate"], "exact_duplicate_preserved")
    flag(out["duplicate_key_conflict"], "duplicate_key_conflicting_prices_preserved")
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, help="Official AGMARKNET/OGD CSV saved under data/raw (default: only when it is the sole CSV in data/raw)")
    parser.add_argument("--download-date", required=True, help="Date you downloaded the source file, YYYY-MM-DD")
    parser.add_argument("--source-url", default=SOURCE_URL, help="Exact official source resource URL")
    parser.add_argument("--allow-overwrite", action="store_true", help="Allow replacing generated processed outputs")
    args = parser.parse_args()
    try:
        datetime.strptime(args.download_date, "%Y-%m-%d")
    except ValueError:
        parser.error("--download-date must be YYYY-MM-DD")
    available_csvs = list(RAW_DIR.glob("*.csv"))
    if args.input is None and len(available_csvs) > 1:
        print(f"Multiple CSV files exist under {RAW_DIR}. Pass --input explicitly; no data was changed.", file=sys.stderr)
        return 2
    source = args.input or (available_csvs[0] if available_csvs else None)
    if source is None:
        print(f"No source CSV found. Download the official variety-wise dataset and save it under {RAW_DIR}.", file=sys.stderr)
        return 2
    if not source.is_absolute():
        source = (ROOT / source).resolve()
    if not source.is_file() or source.suffix.lower() != ".csv":
        print("Input must be an existing CSV file. No data was changed.", file=sys.stderr)
        return 2
    outputs = [PROCESSED_DIR / "agmarknet_telangana_tomato_normalized.csv", PROCESSED_DIR / "agmarknet_telangana_tomato_prices.csv", PROCESSED_DIR / "agmarknet_telangana_tomato_quality_flags.csv", PROCESSED_DIR / "agmarknet_telangana_tomato_manifest.json"]
    if not args.allow_overwrite and any(path.exists() for path in outputs):
        print("Processed output already exists. Use --allow-overwrite after backing up the current output.", file=sys.stderr)
        return 2
    try:
        original = read_source(source)
        mapping = find_columns(original)
        normalized = prepare(original, mapping, source.name, args.download_date, args.source_url)
    except Exception as exc:
        print(f"Preparation stopped: {exc}. Raw input was left unchanged.", file=sys.stderr)
        return 2

    # Keep every input row in normalized output. Target subset includes all Tomato/Telangana
    # rows, including invalid dates/prices, which remain explicitly flagged for review.
    target = normalized.loc[normalized["state"].eq("Telangana") & normalized["commodity"].eq("Tomato")].copy()
    quality = normalized.loc[normalized["is_suspicious"] | normalized["exact_duplicate"] | normalized["duplicate_key_conflict"]].copy()
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    for path in outputs:
        if path.exists() and args.allow_overwrite:
            path.unlink()
    normalized.to_csv(outputs[0], index=False)
    target.to_csv(outputs[1], index=False)
    quality.to_csv(outputs[2], index=False)
    valid_dates = pd.to_datetime(target["arrival_date"], errors="coerce").dropna()
    manifest = {
        "source_url": args.source_url,
        "source_resource": "Variety-wise Daily Market Prices Data of Commodity (AGMARKNET/DMI, data.gov.in)",
        "download_date": args.download_date,
        "dataset_period": {"from": valid_dates.min().strftime("%Y-%m-%d") if not valid_dates.empty else None, "to": valid_dates.max().strftime("%Y-%m-%d") if not valid_dates.empty else None},
        "source_file": source.name,
        "file_format": "CSV",
        "license": LICENSE,
        "license_url": LICENSE_URL,
        "source_record_count": int(len(original)),
        "normalized_record_count": int(len(normalized)),
        "target_record_count": int(len(target)),
        "suspicious_or_duplicate_record_count": int(len(quality)),
        "cleaning_operations": ["Normalized headers and whitespace; retained source text columns", "Normalized dates to ISO YYYY-MM-DD with day-first parsing", "Normalized Tomato/Tomatoes and Telangana spelling/case", "Preserved exact market labels; no alias mapping was applied", "Parsed price columns as numeric; retained raw price strings", "Tagged missing, malformed, negative, zero, inconsistent-band and unit values", "Flagged robust modal-price deviations only for groups with at least 10 observations; review-only", "Flagged exact duplicates and duplicate-key price conflicts; preserved all rows", "Kept every source row in normalized output; wrote Telangana Tomato subset separately"],
        "price_unit_status": "UNVERIFIED when no explicit unit is supplied; no unit is inferred from numeric values or a generic convention.",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
    }
    outputs[3].write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({"normalized": str(outputs[0]), "tomato_telanganamarkets": str(outputs[1]), "quality_flags": str(outputs[2]), "manifest": str(outputs[3]), "source_rows": len(original), "target_rows": len(target), "quality_review_rows": len(quality)}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
