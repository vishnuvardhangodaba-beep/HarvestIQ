"""Black-box FastAPI HTTP tests; run with python -m unittest discover -s tests."""
import io
import json
import os
import socket
import subprocess
import sys
import time
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

import pandas as pd
from fastapi import HTTPException

ROOT = Path(__file__).resolve().parents[1]
PROJECT_ROOT = ROOT.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(PROJECT_ROOT))

from app.forecasting import ForecastDataError, create_forecast, load_market_series, tomato_market_forecast
from app.main import ChatInput, chat, explain
from scripts.prepare_agmarknet_tomato import find_columns, normalize_unit, prepare, read_source
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

class HttpApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        sock = socket.socket(); sock.bind(("127.0.0.1", 0)); cls.port = sock.getsockname()[1]; sock.close()
        env = os.environ.copy(); env["AI_PROVIDER"] = "deterministic"; env.pop("OPENAI_API_KEY", None)
        cls.proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(cls.port)], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        cls.base = f"http://127.0.0.1:{cls.port}"
        deadline = time.time() + 15
        while time.time() < deadline:
            try:
                urlopen(cls.base + "/health", timeout=1).close(); return
            except (URLError, OSError): time.sleep(.2)
        cls.proc.terminate(); raise RuntimeError("FastAPI did not start for HTTP tests")

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate()
        try: cls.proc.wait(timeout=5)
        except subprocess.TimeoutExpired: cls.proc.kill()

    def call(self, path, body=None):
        request = Request(self.base + path, data=None if body is None else json.dumps(body).encode(), headers={} if body is None else {"Content-Type": "application/json"}, method="GET" if body is None else "POST")
        try:
            with urlopen(request, timeout=5) as response: return response.status, json.loads(response.read())
        except HTTPError as error: return error.code, json.loads(error.read())

    def test_health(self): self.assertEqual(self.call("/health")[0], 200)
    def test_shelf_life_rule_is_labeled(self):
        status, body = self.call("/predict/shelf-life", {"crop":"Tomato","harvested_at":"2026-12-09"})
        self.assertEqual(status, 200); self.assertIn("rule-based", body["method"]); self.assertEqual(body["unit"], "days")
    def test_risk_rule_not_probability(self):
        status, body = self.call("/assess/spoilage-risk", {"crop":"Tomato","temperature_c":24,"days_in_storage":2})
        self.assertEqual(status, 200); self.assertIn("not a probability", body["method"])
    def test_loss_arithmetic(self):
        status, body = self.call("/estimate/loss", {"harvested_quantity":12,"current_quantity":9,"quantity_unit":"kg"})
        self.assertEqual(status, 200); self.assertEqual(body["loss_quantity"], 3); self.assertEqual(body["loss_percentage"], 25)
    def test_explanation_fallback(self):
        status, body = self.call("/explain", {"risk":"medium"})
        self.assertEqual(status, 200); self.assertEqual(body["provider"], "deterministic-fallback")
    def test_chat_fallback_is_data_grounded_and_labels_no_llm(self):
        status, body = self.call("/chat", {"question":"Are my latest storage conditions suitable?", "history":[], "context":{"recordCounts":{"storageObservations":1},"storageObservations":[{"observedAt":"2026-12-09T10:00:00Z","temperatureC":13,"humidityPct":88,"crop":"Tomato","recommendedStorage":None}]}})
        self.assertEqual(status, 200)
        self.assertEqual(body["provider"], "deterministic-data-summary")
        self.assertIn("13°C", body["answer"])
        self.assertIn("88%", body["answer"])
        self.assertIn("cannot be verified", body["answer"])
        self.assertIn("does not create new measurements", body["disclaimer"])
        self.assertIn("Deterministic data-only response", body["answer"])
        self.assertIn("AI_PROVIDER=ollama", body["answer"])
    def test_deterministic_chat_summarizes_weather_as_external_forecast_not_sensor_data(self):
        context = {"weatherForecast": {"status": "available", "source": "Open-Meteo forecast", "type": "external weather forecast, not a farm sensor reading", "location": {"name": "Hyderabad", "admin1": "Telangana"}, "retrievedAt": "2026-12-11T10:00:00Z", "currentForecastConditions": {"time": "2026-12-11T15:30", "temperature_2m": 29, "rain": 0}, "sevenDayForecast": {"time": ["2026-12-11"], "precipitation_probability_max": [30], "precipitation_sum": [1.2]}}, "operationalDataAvailability": {"soilMoistureReadings": False}}
        with patch.dict(os.environ, {"AI_PROVIDER": "deterministic"}, clear=True):
            result = chat(ChatInput(question="Will rainfall affect irrigation this week?", context=context))
        self.assertIn("Open-Meteo forecast/model data for Hyderabad, Telangana (not a farm sensor reading)", result["answer"])
        self.assertIn('"precipitation_probability_max": 30', result["answer"])
        self.assertIn("does not establish field rainfall or soil moisture", result["answer"])
    def test_chat_defaults_to_ollama_native_chat_api_without_openai_key(self):
        data = ChatInput(question="How should I plan irrigation?", history=[{"role":"user", "content":"Earlier question"}], context={"recordCounts":{"harvestBatches":2},"operationalDataAvailability":{"soilMoistureReadings":False,"localWeatherForecasts":False,"irrigationSchedules":False,"cropWaterRequirements":False}})
        response = io.BytesIO(json.dumps({"message":{"role":"assistant","content":"Two saved harvest batches are available."},"done":True}).encode())
        with patch.dict(os.environ, {}, clear=True):
            with patch("app.main.urlopen", return_value=response) as mocked:
                result = chat(data)
        self.assertEqual(result["provider"], "ollama")
        self.assertEqual(result["model"], "qwen2.5:3b")
        self.assertIn("Two saved harvest batches", result["answer"])
        request = mocked.call_args.args[0]
        self.assertEqual(request.full_url, "http://127.0.0.1:11434/api/chat")
        self.assertEqual(request.get_method(), "POST")
        self.assertIsNone(request.get_header("Authorization"))
        payload = json.loads(request.data.decode("utf-8"))
        self.assertEqual(payload["model"], "qwen2.5:3b")
        self.assertFalse(payload["stream"])
        self.assertEqual(payload["options"]["temperature"], 0.2)
        self.assertIn("soil moisture", payload["messages"][0]["content"])
        self.assertIn("general suggestions", payload["messages"][0]["content"])
        self.assertEqual(payload["messages"][1], {"role":"user", "content":"Earlier question"})
        self.assertIn('"operationalDataAvailability"', payload["messages"][-1]["content"])
        self.assertIn('"localWeatherForecasts": false', payload["messages"][-1]["content"])
        self.assertEqual(mocked.call_args.kwargs["timeout"], 120)
    def test_explain_defaults_to_ollama_provider(self):
        response = io.BytesIO(json.dumps({"message":{"content":"This result is a planning estimate."},"done":True}).encode())
        with patch.dict(os.environ, {}, clear=True):
            with patch("app.main.urlopen", return_value=response) as mocked:
                result = explain({"remaining_days":7,"method":"rule-based"})
        self.assertEqual(result["provider"], "ollama")
        self.assertEqual(result["model"], "qwen2.5:3b")
        self.assertIn("planning estimate", result["text"])
        self.assertEqual(mocked.call_args.args[0].full_url, "http://127.0.0.1:11434/api/chat")
    def test_ollama_http_failure_returns_clear_error_without_fallback(self):
        error_body = json.dumps({"error":"model is not installed"}).encode()
        upstream_error = HTTPError("http://127.0.0.1:11434/api/chat", 404, "Not Found", {}, io.BytesIO(error_body))
        data = ChatInput(question="Summarize", context={})
        with patch.dict(os.environ, {"AI_PROVIDER":"ollama"}, clear=True):
            with patch("app.main.urlopen", side_effect=upstream_error):
                with self.assertLogs("app.main", level="WARNING") as captured:
                    with self.assertRaises(HTTPException) as raised:
                        chat(data)
        self.assertEqual(raised.exception.status_code, 502)
        self.assertEqual(raised.exception.detail, "Configured Ollama model was not found (HTTP 404); confirm it is downloaded.")
        self.assertNotIn("data-only", raised.exception.detail)
        self.assertTrue(any("upstream_status=404" in item for item in captured.output))
    def test_ollama_timeout_returns_error_without_deterministic_fallback(self):
        data = ChatInput(question="How should I reduce storage losses?", context={})
        with patch.dict(os.environ, {"AI_PROVIDER":"ollama"}, clear=True):
            with patch("app.main.urlopen", side_effect=TimeoutError("private socket details")):
                with self.assertLogs("app.main", level="WARNING") as captured:
                    with self.assertRaises(HTTPException) as raised:
                        chat(data)
        self.assertEqual(raised.exception.status_code, 502)
        self.assertIn("unavailable or timed out", raised.exception.detail)
        self.assertNotIn("private socket details", raised.exception.detail)
        self.assertFalse(any("private socket details" in item for item in captured.output))
    def test_chat_rejects_invalid_question_and_oversized_context(self):
        self.assertEqual(self.call("/chat", {"question":" ","context":{}})[0], 422)
        self.assertEqual(self.call("/chat", {"question":"Summarize","context":{"large":"x"*30001}})[0], 413)
    def test_chat_http_error_reports_safe_upstream_status_and_fields(self):
        api_key = "sk-test-secret-never-log"
        error_body = json.dumps({"error": {
            "message": f"Sensitive upstream message containing {api_key}",
            "type": "invalid_api_key",
            "code": "invalid_api_key",
        }}).encode()
        upstream_error = HTTPError("https://api.openai.com/v1/chat/completions", 401, "Unauthorized", {}, io.BytesIO(error_body))
        data = ChatInput(question="Summarize my records", context={})
        with patch.dict(os.environ, {"AI_PROVIDER": "openai", "OPENAI_API_KEY": api_key, "OPENAI_MODEL": "gpt-4o-mini"}):
            with patch("app.main.urlopen", side_effect=upstream_error):
                with self.assertLogs("app.main", level="WARNING") as captured:
                    with self.assertRaises(HTTPException) as raised:
                        chat(data)
        self.assertEqual(raised.exception.status_code, 502)
        self.assertEqual(raised.exception.detail, "Configured AI provider failed (upstream HTTP 401; type=invalid_api_key; code=invalid_api_key).")
        diagnostic_log = "\n".join(captured.output)
        self.assertIn("upstream_status=401", diagnostic_log)
        self.assertIn("error_type=invalid_api_key", diagnostic_log)
        self.assertIn("error_code=invalid_api_key", diagnostic_log)
        self.assertNotIn(api_key, raised.exception.detail)
        self.assertNotIn(api_key, diagnostic_log)
        self.assertNotIn("Sensitive upstream message", raised.exception.detail)
        self.assertNotIn("Sensitive upstream message", diagnostic_log)
    def test_chat_http_error_with_unparseable_body_returns_limited_diagnostic(self):
        upstream_error = HTTPError("https://api.openai.com/v1/chat/completions", 429, "Too Many Requests", {}, io.BytesIO(b"not-json"))
        data = ChatInput(question="Summarize my records", context={})
        with patch.dict(os.environ, {"AI_PROVIDER": "openai", "OPENAI_API_KEY": "sk-test-secret", "OPENAI_MODEL": "gpt-4o-mini"}):
            with patch("app.main.urlopen", side_effect=upstream_error):
                with self.assertLogs("app.main", level="WARNING") as captured:
                    with self.assertRaises(HTTPException) as raised:
                        chat(data)
        self.assertEqual(raised.exception.status_code, 502)
        self.assertEqual(raised.exception.detail, "Configured AI provider failed (upstream HTTP 429; type=unknown; code=unknown).")
        self.assertTrue(any("upstream_status=429" in item for item in captured.output))
    def test_reject_invalid_inputs(self):
        self.assertEqual(self.call("/assess/spoilage-risk", {"crop":"Tomato","humidity_pct":101})[0], 422)
        self.assertEqual(self.call("/predict/shelf-life", {"crop":"Mango","harvested_at":"2026-12-09"})[0], 422)
        self.assertEqual(self.call("/estimate/loss", {"harvested_quantity":4,"current_quantity":5,"quantity_unit":"kg"})[0], 422)

    def test_tomato_forecast_uses_actual_source_and_reports_limits(self):
        status, body = self.call("/forecast/tomato?horizon=7")
        self.assertEqual(status, 200)
        self.assertEqual(body["market"], "Bowenpally APMC")
        self.assertEqual(body["priceUnitStatus"], "UNVERIFIED")
        self.assertEqual(body["model"]["trained"], False)
        self.assertEqual(body["dataCoverage"]["sourceRows"], 524)
        self.assertEqual(body["dataCoverage"]["dailyObservations"], 375)
        self.assertFalse(body["dataCoverage"]["interpolationUsed"])
        self.assertGreater(body["evaluation"]["test_observations"], 0)
        self.assertEqual(len(body["historical"]), 375)
        self.assertEqual(len(body["forecast"]), 7)
        self.assertGreater(date.fromisoformat(body["forecast"][0]["date"]), date.today())

    def test_tomato_forecast_rejects_unknown_market_and_horizon(self):
        self.assertEqual(self.call("/forecast/tomato?market=Unknown%20Market")[0], 422)
        self.assertEqual(self.call("/forecast/tomato?horizon=15")[0], 422)

    def test_agmarknet_preparation_never_assumes_an_absent_unit(self):
        self.assertEqual(normalize_unit(None, 2).tolist(), ["UNVERIFIED", "UNVERIFIED"])
        self.assertEqual(normalize_unit(pd.Series(["", "INR/kg"]), 2).tolist(), ["UNVERIFIED", "INR/kg"])

    def test_actual_market_labels_stay_separate_and_units_stay_unverified(self):
        raw_path = ROOT.parent / "data" / "raw" / "telangana_hyderabad_tomato_historical_2021_2026.csv"
        frame = read_source(raw_path)
        subset = frame[frame["Market"].isin(["Bowenpally", "Bowenpally APMC"])].groupby("Market", sort=False).head(1)
        normalized = prepare(subset, find_columns(frame), raw_path.name, "2026-12-10", "https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity")
        self.assertEqual(set(normalized["market"].tolist()), {"Bowenpally", "Bowenpally APMC"})
        self.assertEqual(set(normalized["price_unit"].tolist()), {"UNVERIFIED"})
        self.assertTrue(normalized["quality_flags"].str.contains("price_unit_unverified").all())

    def test_missing_forecast_source_fails_clearly(self):
        with patch.dict("os.environ", {"HARVESTIQ_TOMATO_DATASET": "forecast-source-that-is-not-present.csv"}):
            with self.assertRaisesRegex(ForecastDataError, "unavailable"):
                load_market_series()
            with self.assertRaises(HTTPException) as error:
                tomato_market_forecast("Bowenpally APMC", 7)
            self.assertEqual(error.exception.status_code, 503)

    def test_forecast_is_deterministic_and_uses_future_calendar_dates(self):
        series = load_market_series()
        result = create_forecast(series, 3, today=date(2026, 12, 10))
        self.assertEqual([point["date"] for point in result["forecast"]], ["2026-12-11", "2026-12-12", "2026-12-13"])
        self.assertEqual({point["price"] for point in result["forecast"]}, {series["prices"][-1]})
        self.assertEqual(result["priceUnitStatus"], "UNVERIFIED")

if __name__ == "__main__": unittest.main()
