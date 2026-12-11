"""Read-only, evaluated tomato market-price baseline forecasting."""
from __future__ import annotations

import csv
import math
import os
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from statistics import median
from typing import Any

from fastapi import APIRouter, HTTPException, Query

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATASET = ROOT / "data" / "raw" / "telangana_hyderabad_tomato_historical_2021_2026.csv"
SUPPORTED_MARKET = "Bowenpally APMC"
MODEL_NAME = "Last-observation persistence baseline"
MODEL_VERSION = "tomato-persistence-v1"
router = APIRouter()


class ForecastDataError(Exception):
    """Raised when the local source cannot safely support the selected series."""


def _dataset_path() -> Path:
    configured = os.environ.get("HARVESTIQ_TOMATO_DATASET", "").strip()
    if not configured:
        return DEFAULT_DATASET
    path = Path(configured).expanduser()
    return path.resolve() if path.is_absolute() else (ROOT / path).resolve()


def load_market_series(market: str = SUPPORTED_MARKET) -> dict[str, Any]:
    """Load the exact source market label; never edit, impute, or merge source rows."""
    if market != SUPPORTED_MARKET:
        raise ForecastDataError(f"No evaluated forecast is configured for market label '{market}'. Available series: {SUPPORTED_MARKET}.")

    path = _dataset_path()
    if not path.is_file():
        raise ForecastDataError(f"Historical source file is unavailable: {path.name}.")

    required = {"Arrival_Date", "Commodity", "District", "Market", "Modal_Price", "State", "Variety", "Grade"}
    grouped: dict[date, list[float]] = defaultdict(list)
    seen_keys: set[tuple[date, str, str]] = set()
    source_rows = 0
    try:
        with path.open("r", encoding="utf-8-sig", newline="") as source:
            reader = csv.DictReader(source)
            if not reader.fieldnames or not required.issubset(reader.fieldnames):
                raise ForecastDataError("Historical source is missing required AGMARKNET columns.")
            for row_number, row in enumerate(reader, start=2):
                if row.get("Market", "").strip() != market or row.get("Commodity", "").strip().casefold() != "tomato":
                    continue
                if row.get("State", "").strip().casefold() != "telangana" or row.get("District", "").strip().casefold() != "hyderabad":
                    continue
                source_rows += 1
                try:
                    observed_date = datetime.strptime(row["Arrival_Date"].strip(), "%d/%m/%Y").date()
                    price = float(row["Modal_Price"])
                    minimum = float(row["Min_Price"])
                    maximum = float(row["Max_Price"])
                except (TypeError, ValueError, KeyError) as exc:
                    raise ForecastDataError(f"Invalid date or price in selected market series at source row {row_number}.") from exc
                if not all(math.isfinite(value) for value in (price, minimum, maximum)) or minimum <= 0 or not minimum <= price <= maximum:
                    raise ForecastDataError(f"Invalid min/modal/max price relationship at source row {row_number}.")
                key = (observed_date, row["Variety"].strip(), row["Grade"].strip())
                if key in seen_keys:
                    raise ForecastDataError(f"Repeated date/variety/grade key in selected market series at source row {row_number}; review the source before forecasting.")
                seen_keys.add(key)
                grouped[observed_date].append(price)
    except OSError as exc:
        raise ForecastDataError("Historical source file could not be read.") from exc
    except csv.Error as exc:
        raise ForecastDataError("Historical source CSV could not be parsed.") from exc

    dates = sorted(grouped)
    if len(dates) < 100:
        raise ForecastDataError(f"The selected market has only {len(dates)} distinct dates; at least 100 validated dates are required for this baseline.")

    # Multiple variety-level modal prices on one date are represented by their median.
    # This is an explicit descriptive aggregation, not a quantity-weighted market price.
    prices = [float(median(grouped[day])) for day in dates]
    span_days = (dates[-1] - dates[0]).days + 1
    return {
        "dates": dates,
        "prices": prices,
        "source_rows": source_rows,
        "daily_observations": len(dates),
        "first_date": dates[0],
        "last_date": dates[-1],
        "span_days": span_days,
        "missing_calendar_days": max(0, span_days - len(dates)),
        "source_file": path.name,
    }


def _metrics(actual: list[float], predicted: list[float]) -> dict[str, float]:
    absolute_errors = [abs(a - p) for a, p in zip(actual, predicted)]
    squared_errors = [(a - p) ** 2 for a, p in zip(actual, predicted)]
    smape_values = [2 * abs(a - p) / (abs(a) + abs(p)) for a, p in zip(actual, predicted) if abs(a) + abs(p)]
    return {
        "mae": round(sum(absolute_errors) / len(absolute_errors), 2),
        "rmse": round(math.sqrt(sum(squared_errors) / len(squared_errors)), 2),
        "smape_pct": round((sum(smape_values) / len(smape_values) * 100) if smape_values else 0.0, 2),
    }


def evaluate_persistence(series: dict[str, Any]) -> dict[str, Any]:
    """One-step-ahead chronological 70/15/15 split; final 15% is held-out test."""
    dates: list[date] = series["dates"]
    prices: list[float] = series["prices"]
    # Reserve 30 initial observations so candidate lag-based models and the baseline
    # are compared over the same chronological validation/test windows.
    usable_dates, usable_prices = dates[30:], prices[30:]
    count = len(usable_prices)
    validation_start = int(count * 0.70)
    test_start = int(count * 0.85)
    if test_start <= validation_start or test_start >= count:
        raise ForecastDataError("Not enough chronological observations for a holdout evaluation.")
    test_actual = usable_prices[test_start:]
    test_predicted = usable_prices[test_start - 1:-1]
    return {
        **_metrics(test_actual, test_predicted),
        "method": "one-step persistence: previous reported daily median",
        "test_observations": len(test_actual),
        "test_from": usable_dates[test_start].isoformat(),
        "test_to": usable_dates[-1].isoformat(),
        "split": "chronological 70% development / 15% validation / 15% final test; first 30 dates reserved for lag warm-up",
        "metric_unit": "raw source price scale; source unit unverified",
    }


def create_forecast(series: dict[str, Any], horizon: int, today: date | None = None) -> dict[str, Any]:
    dates: list[date] = series["dates"]
    prices: list[float] = series["prices"]
    current_day = today or date.today()
    latest = dates[-1]
    forecast_start = max(latest + timedelta(days=1), current_day + timedelta(days=1))
    predictions = [
        {"date": (forecast_start + timedelta(days=step)).isoformat(), "price": prices[-1]}
        for step in range(horizon)
    ]
    return {
        "crop": "Tomato",
        "market": SUPPORTED_MARKET,
        "marketLabelPolicy": "Exact source label only; not merged with 'Bowenpally'.",
        "priceUnit": None,
        "priceUnitStatus": "UNVERIFIED",
        "priceUnitNote": "The source file has no price-unit field. Values and metrics are returned in the unverified raw source scale; do not read them as INR/quintal.",
        "historical": [
            {"date": day.isoformat(), "price": price}
            for day, price in zip(dates, prices)
        ],
        "forecast": predictions,
        "horizonDays": horizon,
        "model": {
            "name": MODEL_NAME,
            "version": MODEL_VERSION,
            "trained": False,
            "explanation": "Each forecast carries forward the latest observed daily median. Chronological validation did not justify replacing this baseline with the tested sklearn candidates.",
            "limitation": "Exploratory reference only; not a calibrated or reliable selling recommendation.",
        },
        "evaluation": evaluate_persistence(series),
        "dataCoverage": {
            "sourceFile": series["source_file"],
            "sourceRows": series["source_rows"],
            "dailyObservations": series["daily_observations"],
            "from": series["first_date"].isoformat(),
            "to": series["last_date"].isoformat(),
            "missingCalendarDays": series["missing_calendar_days"],
            "interpolationUsed": False,
            "dailyAggregation": "Median of reported variety-level modal prices for each date; not quantity weighted.",
            "latestObservationAgeDays": max(0, (current_day - latest).days),
            "unreportedDaysBeforeForecast": max(0, (forecast_start - latest).days - 1),
        },
        "warnings": [
            "Source price unit is not documented in the CSV; values are not labeled or converted to currency per unit.",
            "Bowenpally and Bowenpally APMC remain separate source labels because no verified market-ID crosswalk is present.",
            "This baseline repeats the last observed median; use it for reference only, not as a promise of future prices.",
        ],
    }


@router.get("/forecast/tomato")
def tomato_market_forecast(
    market: str = Query(default=SUPPORTED_MARKET, min_length=1, max_length=100),
    horizon: int = Query(default=7, ge=1, le=14),
):
    if market != SUPPORTED_MARKET:
        raise HTTPException(status_code=422, detail=f"No evaluated forecast is configured for market label '{market}'. Available series: {SUPPORTED_MARKET}.")
    try:
        series = load_market_series(market)
        return create_forecast(series, horizon)
    except ForecastDataError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
