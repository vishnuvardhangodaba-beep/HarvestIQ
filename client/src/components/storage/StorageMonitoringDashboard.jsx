import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { buildChartSeries, latestFiniteReading } from '../../utils/storageAnalytics';
import StorageHistoryChart from './StorageHistoryChart';

const ranges = [{ value: '24h', label: '24 hours' }, { value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }, { value: 'all', label: 'All available' }];

function MetricCard({ label, reading, field, unit }) {
  const value = reading && Number.isFinite(Number(reading[field])) ? `${Number(reading[field]).toFixed(1)} ${unit}` : 'No reading';
  return <article className="storage-metric-card"><span>{label}</span><strong>{value}</strong><small>{reading ? <>{new Date(reading.observedAt).toLocaleString()} · {reading.source === 'simulated' ? <b className="simulated-badge">SIMULATED</b> : reading.source}</> : 'No valid observation available'}</small></article>;
}

export default function StorageMonitoringDashboard({ batches = [], crops = [], onRecordsChanged, refreshKey = 0 }) {
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [range, setRange] = useState('7d');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [simulator, setSimulator] = useState({ active: false, status: 'stopped' });
  const [busy, setBusy] = useState(false);
  const [thresholdForm, setThresholdForm] = useState({ temperatureMinC: '', temperatureMaxC: '', humidityMinPct: '', humidityMaxPct: '' });
  const [thresholdVersion, setThresholdVersion] = useState('');
  const [simForm, setSimForm] = useState({ intervalSeconds: 10, durationSeconds: 120, maxReadings: 12, baseTemperatureC: 22, baseHumidityPct: 65, temperatureVariationC: 1.5, humidityVariationPct: 5 });

  const batchId = batches.some((batch) => batch._id === selectedBatchId) ? selectedBatchId : batches[0]?._id || '';

  const loadAnalytics = useCallback(async () => {
    if (!batchId) { setAnalytics(null); return; }
    setLoading(true); setError('');
    try {
      const { data } = await api.get('/storage-analytics', { params: { batchId, range } });
      setAnalytics(data);
      const threshold = data.threshold || {};
      const version = `${batchId}:${threshold.updatedAt || 'unset'}`;
      if (version !== thresholdVersion) {
        setThresholdVersion(version);
        setThresholdForm({ temperatureMinC: threshold.temperatureMinC ?? '', temperatureMaxC: threshold.temperatureMaxC ?? '', humidityMinPct: threshold.humidityMinPct ?? '', humidityMaxPct: threshold.humidityMaxPct ?? '' });
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load storage history. Check the API and database.');
    } finally { setLoading(false); }
  }, [batchId, range, thresholdVersion]);

  const loadSimulator = useCallback(async () => {
    try { const { data } = await api.get('/storage-simulator/status'); setSimulator(data); }
    catch { setSimulator({ active: false, status: 'unavailable' }); }
  }, []);

  useEffect(() => { queueMicrotask(() => { void loadAnalytics(); }); }, [loadAnalytics, refreshKey]);
  useEffect(() => { queueMicrotask(() => { void loadSimulator(); }); }, [loadSimulator]);
  useEffect(() => {
    if (!simulator.active) return undefined;
    const timer = setInterval(() => { void loadSimulator(); void loadAnalytics(); onRecordsChanged?.(); }, 5000);
    return () => clearInterval(timer);
  }, [simulator.active, loadSimulator, loadAnalytics, onRecordsChanged]);

  const selectedBatch = batches.find((batch) => batch._id === batchId);
  const runningBatch = batches.find((batch) => batch._id === simulator.batchId);
  const crop = crops.find((item) => item._id === selectedBatch?.crop);
  const readings = analytics?.readings || EMPTY_READINGS;
  const temperatureSeries = buildChartSeries(readings, 'temperatureC');
  const humiditySeries = buildChartSeries(readings, 'humidityPct');
  const latestTemperature = latestFiniteReading(readings, 'temperatureC');
  const latestHumidity = latestFiniteReading(readings, 'humidityPct');
  const lastReading = readings.at(-1);
  const alerts = analytics?.alerts || [];

  async function startSimulator(event) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try {
      const { data } = await api.post('/storage-simulator/start', { ...simForm, batchId });
      setSimulator(data); setNotice(`Simulation started (${data.runId}). Every generated observation is marked SIMULATED.`);
      await Promise.all([loadAnalytics(), loadSimulator()]); onRecordsChanged?.();
    } catch (requestError) { setError(requestError.response?.data?.message || 'Simulator could not start. Confirm demo mode, demo database, and simulator enablement.'); }
    finally { setBusy(false); }
  }

  async function stopSimulator() {
    setBusy(true); setError(''); setNotice('');
    try {
      const { data } = await api.post('/storage-simulator/stop', { runId: simulator.runId });
      setSimulator(data); setNotice(`Simulation stopped. ${data.generatedCount} simulated readings remain in the demo database.`);
      await Promise.all([loadAnalytics(), loadSimulator()]); onRecordsChanged?.();
    } catch (requestError) { setError(requestError.response?.data?.message || 'Could not stop the active simulation.'); }
    finally { setBusy(false); }
  }

  async function saveThresholds(event) {
    event.preventDefault(); if (!crop?._id) return;
    setBusy(true); setError(''); setNotice('');
    const values = Object.fromEntries(Object.entries(thresholdForm).filter(([, value]) => value !== '').map(([key, value]) => [key, Number(value)]));
    try {
      await api.put(`/storage-thresholds/${crop._id}`, values);
      setNotice('User-configured thresholds saved. These are not verified agricultural recommendations.');
      await loadAnalytics();
    } catch (requestError) { setError(requestError.response?.data?.message || 'Thresholds could not be saved. Check the ranges.'); }
    finally { setBusy(false); }
  }

  return <section className="storage-intelligence">
    <div className="storage-intro"><div><span className="eyebrow">SMART STORAGE · DEVELOPMENT SIMULATOR</span><h2>Storage conditions</h2><p>Recorded observations and user-configured rules. Simulated readings are not physical sensor data or agricultural guidance.</p></div><button className="refresh" onClick={() => { void loadAnalytics(); void loadSimulator(); }}>↻ Refresh</button></div>
    {error && <div className="alert error" role="alert">{error}</div>}{notice && <div className="alert success" role="status">{notice}</div>}

    <div className="storage-toolbar"><label>Harvest batch<select value={batchId} onChange={(event) => setSelectedBatchId(event.target.value)}><option value="">Select a batch</option>{batches.map((batch) => <option key={batch._id} value={batch._id}>{crops.find((item) => item._id === batch.crop)?.name || 'Crop'} · {batch.variety || 'Batch'} · {batch.quantity} {batch.quantityUnit}</option>)}</select></label><label>History range<select value={range} onChange={(event) => setRange(event.target.value)}>{ranges.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label><div className="storage-last-reading"><span>Last reading</span><b>{lastReading ? new Date(lastReading.observedAt).toLocaleString() : 'No readings yet'}</b></div></div>

    {!batches.length ? <div className="empty storage-empty"><h3>No harvest batches available</h3><p>Create a crop and harvest batch before monitoring storage.</p></div> : <>
      <div className="storage-metric-grid"><MetricCard label="Latest temperature" reading={latestTemperature} field="temperatureC" unit="°C" /><MetricCard label="Latest humidity" reading={latestHumidity} field="humidityPct" unit="%" /><article className="storage-metric-card"><span>Selected batch</span><strong>{crop?.name || 'Crop'}</strong><small>{selectedBatch?.variety || 'Harvest batch'} · {selectedBatch?.quantity} {selectedBatch?.quantityUnit}</small></article><article className="storage-metric-card"><span>Simulator status</span><strong>{simulator.active ? 'Running' : simulator.available ? 'Stopped' : 'Disabled'}</strong><small>{simulator.active ? <><b className="simulated-badge">SIMULATED</b> · {simulator.generatedCount}/{simulator.maxReadings} readings</> : simulator.available ? 'Ready in the isolated demo database' : 'Enable explicitly in demo mode on harvestiq_demo'}</small></article></div>

      {loading && !analytics ? <div className="empty">Loading storage history…</div> : error && !analytics ? <div className="empty">Storage history is unavailable.</div> : <>
        <div className="storage-chart-grid"><StorageHistoryChart title="Temperature history" unit="°C" color="#d67a42" data={temperatureSeries} emptyMessage="No valid temperature readings in this period." /><StorageHistoryChart title="Humidity history" unit="%" color="#4f8aa0" data={humiditySeries} emptyMessage="No valid humidity readings in this period." /></div>
        {analytics?.truncated && <p className="storage-data-note">Showing the most recent 2,000 readings in this selected range.</p>}
      </>}

      <div className="storage-tools-grid">
        <section className="storage-tool-card"><div className="storage-tool-heading"><div><h3>Sensor simulator</h3><p>Deterministic illustrative values; not physical readings or crop recommendations.</p></div><b className="simulated-badge">SIMULATED</b></div>
          {simulator.active ? <div className="simulator-running"><p>Run <code>{simulator.runId}</code> · {simulator.generatedCount} of {simulator.maxReadings} generated for {runningBatch?.variety || 'the active batch'}.</p><button className="button danger-button" disabled={busy} onClick={stopSimulator}>■ Stop simulator</button></div> : <form className="storage-config-form" onSubmit={startSimulator}>
            <label>Interval (seconds)<input type="number" min="5" max="60" value={simForm.intervalSeconds} onChange={(e) => setSimForm({ ...simForm, intervalSeconds: Number(e.target.value) })} /></label><label>Duration (seconds)<input type="number" min="30" max="600" value={simForm.durationSeconds} onChange={(e) => setSimForm({ ...simForm, durationSeconds: Number(e.target.value) })} /></label><label>Maximum readings<input type="number" min="1" max="60" value={simForm.maxReadings} onChange={(e) => setSimForm({ ...simForm, maxReadings: Number(e.target.value) })} /></label><label>Illustrative baseline temp (°C)<input type="number" min="-30" max="70" step="0.1" value={simForm.baseTemperatureC} onChange={(e) => setSimForm({ ...simForm, baseTemperatureC: Number(e.target.value) })} /></label><label>Illustrative baseline humidity (%)<input type="number" min="0" max="100" step="0.1" value={simForm.baseHumidityPct} onChange={(e) => setSimForm({ ...simForm, baseHumidityPct: Number(e.target.value) })} /></label><div className="storage-form-action"><button className="button" disabled={busy || !batchId || !simulator.available}>▶ Start simulation</button></div>
          </form>}
        </section>

        <section className="storage-tool-card"><div className="storage-tool-heading"><div><h3>User-configured thresholds</h3><p>Rule-based warnings only. These values are not verified crop recommendations.</p></div><span className="rule-badge">RULE BASED</span></div>
          <form className="storage-config-form" onSubmit={saveThresholds}><label>Minimum temperature (°C)<input type="number" step="any" value={thresholdForm.temperatureMinC} onChange={(e) => setThresholdForm({ ...thresholdForm, temperatureMinC: e.target.value })} /></label><label>Maximum temperature (°C)<input type="number" step="any" value={thresholdForm.temperatureMaxC} onChange={(e) => setThresholdForm({ ...thresholdForm, temperatureMaxC: e.target.value })} /></label><label>Minimum humidity (%)<input type="number" min="0" max="100" step="any" value={thresholdForm.humidityMinPct} onChange={(e) => setThresholdForm({ ...thresholdForm, humidityMinPct: e.target.value })} /></label><label>Maximum humidity (%)<input type="number" min="0" max="100" step="any" value={thresholdForm.humidityMaxPct} onChange={(e) => setThresholdForm({ ...thresholdForm, humidityMaxPct: e.target.value })} /></label><div className="storage-form-action"><button className="outline-button" disabled={busy || !crop?._id}>Save user thresholds</button></div></form>
        </section>
      </div>

      <section className="storage-alert-panel"><div className="storage-tool-heading"><div><h3>Condition warnings</h3><p>Evaluated from valid readings and the selected crop’s user-configured thresholds.</p></div><span className="rule-badge">RULE BASED · NOT AI</span></div>{alerts.length ? <ul className="storage-alert-list">{alerts.map((alert) => <li key={alert.id}><b>Warning</b><span>{alert.message}</span><small>{new Date(alert.observedAt).toLocaleString()} · {alert.source === 'simulated' && <b className="simulated-badge">SIMULATED</b>}</small></li>)}</ul> : <div className="empty compact"><h3>No threshold warnings</h3><p>{analytics?.threshold ? 'No valid readings in this period exceeded your configured bounds.' : 'Configure at least one user threshold to evaluate readings.'}</p></div>}</section>
    </>}
  </section>;
}

const EMPTY_READINGS = [];
