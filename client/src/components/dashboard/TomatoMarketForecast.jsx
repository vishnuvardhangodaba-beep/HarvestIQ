import { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../services/api.js';
import { buildForecastChartData } from '../../utils/marketForecast.js';
import './TomatoMarketForecast.css';

const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function dateLabel(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function errorMessage(error) {
  return error.response?.data?.message || error.response?.data?.detail || 'Market forecast could not be loaded. Check the Express and FastAPI service status.';
}

export default function TomatoMarketForecast() {
  const [horizon, setHorizon] = useState(7);
  const [refreshKey, setRefreshKey] = useState(0);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const chartData = useMemo(() => buildForecastChartData(forecast), [forecast]);

  useEffect(() => {
    const controller = new AbortController();
    async function requestForecast() {
      try {
        const response = await api.get('/ml/tomato-market-forecast', { params: { horizon }, signal: controller.signal });
        if (!controller.signal.aborted) setForecast(response.data);
      } catch (requestError) {
        if (!controller.signal.aborted && requestError.name !== 'CanceledError' && requestError.code !== 'ERR_CANCELED') {
          setForecast(null);
          setError(errorMessage(requestError));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void requestForecast();
    return () => controller.abort();
  }, [horizon, refreshKey]);

  const evaluation = forecast?.evaluation;
  const coverage = forecast?.dataCoverage;

  return <section className="tomato-forecast" aria-labelledby="tomato-forecast-title">
    <div className="tomato-forecast-heading">
      <div>
        <span className="eyebrow">AGMARKNET HISTORICAL SERIES</span>
        <h2 id="tomato-forecast-title">Tomato market price reference</h2>
        <p>Historical market observations and an evaluated short-horizon reference forecast.</p>
      </div>
      <div className="tomato-forecast-controls">
        <label>Forecast days
        <select aria-label="Forecast days" value={horizon} onChange={(event) => { setLoading(true); setError(''); setHorizon(Number(event.target.value)); }}>
            {[7, 14].map((days) => <option key={days} value={days}>{days} days</option>)}
          </select>
        </label>
        <button className="outline-button" type="button" disabled={loading} onClick={() => { setLoading(true); setError(''); setRefreshKey((key) => key + 1); }}>
          {loading ? 'Loading…' : 'Refresh market data'}
        </button>
      </div>
    </div>

    {error && <div className="alert error tomato-forecast-error" role="alert">{error}</div>}
    {loading && !forecast && <div className="tomato-forecast-empty" role="status">Loading actual market history and forecast…</div>}

    {forecast && <>
      <div className="tomato-forecast-notice" role="note">
        <strong>Price unit is unverified.</strong> {forecast.priceUnitNote} Forecasts use the last reported median and are for reference only.
      </div>
      <div className="tomato-forecast-summary">
        <article><span>Market label</span><strong>{forecast.market}</strong><small>Kept separate from “Bowenpally”</small></article>
        <article><span>Daily observations</span><strong>{numberFormat.format(coverage.dailyObservations)}</strong><small>{dateLabel(coverage.from)} – {dateLabel(coverage.to)}</small></article>
        <article><span>Holdout MAE</span><strong>{numberFormat.format(evaluation.mae)}</strong><small>Raw source scale · {evaluation.test_observations} test dates</small></article>
        <article><span>Holdout RMSE</span><strong>{numberFormat.format(evaluation.rmse)}</strong><small>Final chronological test segment</small></article>
        <article><span>Holdout sMAPE</span><strong>{numberFormat.format(evaluation.smape_pct)}%</strong><small>Scale-independent test metric</small></article>
      </div>
      <article className="tomato-forecast-chart-card">
        <div className="tomato-forecast-chart-heading">
          <div><h3>Observed history and forecast dates</h3><p>Daily median of reported variety-level modal prices; unreported dates remain visible as gaps.</p></div>
          <span className="tomato-forecast-model">{forecast.model.name} · {forecast.model.version}</span>
        </div>
        {loading ? <div className="tomato-forecast-empty" role="status">Refreshing actual market data…</div> : chartData.length ? <div className="tomato-forecast-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 18, left: 2, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8eee8" />
              <XAxis dataKey="date" tickFormatter={dateLabel} minTickGap={35} tick={{ fontSize: 10, fill: '#718078' }} />
              <YAxis tickFormatter={(value) => numberFormat.format(value)} width={66} tick={{ fontSize: 10, fill: '#718078' }} />
              <Tooltip labelFormatter={dateLabel} formatter={(value, name) => [value == null ? '—' : numberFormat.format(value), name === 'historicalPrice' ? 'Historical daily median' : 'Baseline forecast']} />
              <Legend formatter={(value) => value === 'historicalPrice' ? 'Historical daily median' : 'Baseline forecast'} />
              <Line type="monotone" dataKey="historicalPrice" name="historicalPrice" stroke="#47765a" strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="forecastPrice" name="forecastPrice" stroke="#cb8c3d" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 2 }} connectNulls={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div> : <div className="tomato-forecast-empty">No market history is available for this exact market label.</div>}
        {coverage && <p className="tomato-forecast-footnote">Source file: {coverage.sourceFile} · {numberFormat.format(coverage.sourceRows)} source rows · {coverage.missingCalendarDays} unreported calendar days kept missing · latest observation age: {coverage.latestObservationAgeDays} day(s). No missing prices were interpolated.</p>}
        <details className="tomato-forecast-details"><summary>Model and evaluation limits</summary><p>{forecast.model.explanation} {forecast.model.limitation}</p><p>Test window: {dateLabel(evaluation.test_from)} – {dateLabel(evaluation.test_to)}. MAE {numberFormat.format(evaluation.mae)}, RMSE {numberFormat.format(evaluation.rmse)}, sMAPE {numberFormat.format(evaluation.smape_pct)}%. All metrics are in the unverified raw source scale.</p>{forecast.warnings.map((warning) => <p key={warning}>{warning}</p>)}</details>
      </article>
    </>}
  </section>;
}
