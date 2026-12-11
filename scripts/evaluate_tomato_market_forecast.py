"""Chronologically compare sklearn regressors with a persistence baseline.

Reads the existing tomato source CSV only. It writes no model, processed data, or
other file. Run with ml-service/.venv/Scripts/python.exe on Windows.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
from sklearn.ensemble import ExtraTreesRegressor, HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ml-service"))
from app.forecasting import load_market_series  # noqa: E402


def make_features(dates, prices):
    rows = []
    for index, day in enumerate(dates):
        past = prices[:index]
        gap = (day - dates[index - 1]).days if index else 1
        lags = [past[-lag] if len(past) >= lag else np.nan for lag in (1, 2, 3, 7, 14, 30)]
        rolling_medians = [float(np.median(past[-window:])) if len(past) >= window else np.nan for window in (7, 14, 30)]
        day_of_year = day.timetuple().tm_yday
        rows.append([*lags, *rolling_medians, min(gap, 14), day.weekday(), math.sin(2 * math.pi * day_of_year / 365.25), math.cos(2 * math.pi * day_of_year / 365.25)])
    return np.asarray(rows, dtype=float)


def metrics(actual, predicted):
    denominator = np.abs(actual) + np.abs(predicted)
    smape = np.divide(2 * np.abs(actual - predicted), denominator, out=np.zeros_like(actual, dtype=float), where=denominator != 0)
    return {
        "mae": round(float(mean_absolute_error(actual, predicted)), 2),
        "rmse": round(float(mean_squared_error(actual, predicted) ** 0.5), 2),
        "smape_pct": round(float(smape.mean() * 100), 2),
    }


def main():
    series = load_market_series()
    all_dates, all_prices = series["dates"], np.asarray(series["prices"], dtype=float)
    features = make_features(all_dates, all_prices)
    usable_dates, target = all_dates[30:], all_prices[30:]
    features = features[30:]
    count = len(target)
    train_end = int(count * 0.70)
    validation_end = int(count * 0.85)
    train_x, train_y = features[:train_end], target[:train_end]
    validation_x, validation_y = features[train_end:validation_end], target[train_end:validation_end]
    validation_baseline = target[train_end - 1:validation_end - 1]

    candidates = {
        "RandomForestRegressor": RandomForestRegressor(n_estimators=100, min_samples_leaf=3, max_features=0.8, random_state=42, n_jobs=1),
        "ExtraTreesRegressor": ExtraTreesRegressor(n_estimators=100, min_samples_leaf=4, max_features=0.8, random_state=42, n_jobs=1),
        "HistGradientBoostingRegressor": HistGradientBoostingRegressor(max_iter=100, max_leaf_nodes=5, l2_regularization=1, random_state=42),
        "Ridge": make_pipeline(StandardScaler(), Ridge(alpha=50)),
    }
    validation_results = {"last-observation persistence": metrics(validation_y, validation_baseline)}
    for name, model in candidates.items():
        model.fit(train_x, train_y)
        validation_results[name] = metrics(validation_y, model.predict(validation_x))

    winner = min(validation_results, key=lambda name: validation_results[name]["mae"])
    test_actual = target[validation_end:]
    test_baseline = target[validation_end - 1:-1]
    output = {
        "market": "Bowenpally APMC (exact source label)",
        "source_file": series["source_file"],
        "source_rows": series["source_rows"],
        "daily_observations": series["daily_observations"],
        "source_price_unit": "UNVERIFIED; metrics are raw source values",
        "aggregation": "Median of variety-level modal prices per reporting date; no interpolation.",
        "candidate_validation": validation_results,
        "selected_by_validation_mae": winner,
        "final_chronological_test": {
            **metrics(test_actual, test_baseline),
            "model": "last-observation persistence baseline",
            "observations": len(test_actual),
            "from": usable_dates[validation_end].isoformat(),
            "to": usable_dates[-1].isoformat(),
        },
        "artifacts_written": False,
    }
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
