import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const quantityFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const percentageFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function formatByUnit(groups, field) {
  if (!groups?.length) return '—';
  return groups.map((group) => `${quantityFormat.format(group[field])} ${group.unit}`).join(' · ');
}

function formatWeightedLoss(analytics) {
  const groups = analytics?.totalsByUnit || [];
  if (!groups.length) return '—';
  if (groups.length === 1) return `${percentageFormat.format(groups[0].weightedLossPercentage)}%`;
  return groups.map((group) => `${percentageFormat.format(group.weightedLossPercentage)}% ${group.unit}`).join(' · ');
}

function dateLabel(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString();
}

export default function LossAnalytics({ analytics, loading, error }) {
  const unitGroups = analytics?.totalsByUnit || [];
  const [selectedUnitKey, setSelectedUnitKey] = useState('');
  const selectedUnit = unitGroups.find((group) => group.unitKey === selectedUnitKey) || unitGroups[0];
  const cropRows = (analytics?.cropBreakdown || []).filter((row) => row.unitKey === selectedUnit?.unitKey);
  const trendSeries = (analytics?.historyByUnit || []).filter((series) => series.points.length >= 2);

  return <section className="loss-analytics" aria-labelledby="loss-analytics-title">
    <div className="loss-analytics-heading">
      <div><span className="eyebrow">SAVED ASSESSMENTS</span><h2 id="loss-analytics-title">Post-harvest loss analytics</h2><p>Calculated from saved assessment records. Quantities are kept separate when units differ.</p></div>
      {unitGroups.length > 1 && <label className="loss-unit-select">Chart unit<select value={selectedUnit?.unitKey || ''} onChange={(event) => setSelectedUnitKey(event.target.value)}>{unitGroups.map((group) => <option key={group.unitKey} value={group.unitKey}>{group.unit}</option>)}</select></label>}
    </div>

    {error && <div className="alert error loss-analytics-error" role="alert">Loss analytics could not be loaded: {error}</div>}

    <div className="loss-summary-grid" aria-live="polite">
      <article className="loss-summary-card"><span>Total loss assessments</span><strong>{loading ? '—' : (analytics?.totalAssessments ?? '—')}</strong><small>Saved records in the database</small></article>
      <article className="loss-summary-card"><span>Total harvested quantity</span><strong>{loading ? '—' : formatByUnit(unitGroups, 'harvestedQuantity')}</strong><small>{unitGroups.length > 1 ? 'Shown separately by unit' : selectedUnit ? `Unit: ${selectedUnit.unit}` : 'No valid quantity pairs'}</small></article>
      <article className="loss-summary-card"><span>Total spoiled quantity</span><strong>{loading ? '—' : formatByUnit(unitGroups, 'spoiledQuantity')}</strong><small>{unitGroups.length > 1 ? 'Shown separately by unit' : selectedUnit ? `Unit: ${selectedUnit.unit}` : 'No valid quantity pairs'}</small></article>
      <article className="loss-summary-card"><span>Weighted loss percentage</span><strong>{loading ? '—' : formatWeightedLoss(analytics)}</strong><small>{unitGroups.length > 1 ? 'Calculated separately for each unit' : selectedUnit ? `Σ spoiled ÷ Σ harvested · ${selectedUnit.unit}` : 'Requires valid harvested and spoiled quantities'}</small></article>
    </div>

    {!loading && analytics && analytics.excludedAssessmentCount > 0 && <p className="loss-data-note">{analytics.excludedAssessmentCount} of {analytics.totalAssessments} assessment(s) excluded from quantity totals because harvested quantity, spoiled quantity, or unit is missing or invalid. Spoiled quantity must be between zero and harvested quantity.</p>}
    {!loading && analytics && analytics.unclassifiedCropAssessmentCount > 0 && <p className="loss-data-note">{analytics.unclassifiedCropAssessmentCount} valid assessment(s) could not be linked to a crop and are omitted from the crop breakdown.</p>}
    {!loading && analytics && analytics.undatedAssessmentCount > 0 && <p className="loss-data-note">{analytics.undatedAssessmentCount} valid assessment(s) have no usable date and are omitted from the history chart.</p>}

    <div className="loss-chart-grid">
      <article className="loss-chart-card">
        <div className="loss-chart-heading"><div><h3>Harvested vs spoiled quantity</h3><p>{selectedUnit ? `Comparison in ${selectedUnit.unit}` : 'A valid unit and quantity pair are required.'}</p></div></div>
        {loading ? <div className="loss-chart-empty">Loading assessment analytics…</div> : selectedUnit ? <div className="loss-chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={[{ name: 'Harvested', quantity: selectedUnit.harvestedQuantity }, { name: 'Spoiled', quantity: selectedUnit.spoiledQuantity }]} margin={{ top: 10, right: 18, left: 4, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" stroke="#e9eee9"/><XAxis dataKey="name"/><YAxis unit={` ${selectedUnit.unit}`} width={70}/><Tooltip formatter={(value) => [`${quantityFormat.format(Number(value))} ${selectedUnit.unit}`, 'Quantity']}/><Bar dataKey="quantity" fill="#4f8b62" radius={[5, 5, 0, 0]} isAnimationActive={false}/></BarChart></ResponsiveContainer></div> : <div className="loss-chart-empty">No valid assessment quantities to compare yet.</div>}
      </article>

      <article className="loss-chart-card">
        <div className="loss-chart-heading"><div><h3>Crop-wise loss breakdown</h3><p>{selectedUnit ? `Harvested and spoiled quantities · ${selectedUnit.unit}` : 'Uses assessment → batch → crop links.'}</p></div></div>
        {loading ? <div className="loss-chart-empty">Loading crop breakdown…</div> : cropRows.length ? <div className="loss-chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={cropRows} layout="vertical" margin={{ top: 8, right: 18, left: 8, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" stroke="#e9eee9"/><XAxis type="number" unit={` ${selectedUnit.unit}`}/><YAxis type="category" dataKey="cropName" width={90}/><Tooltip formatter={(value, name) => [`${quantityFormat.format(Number(value))} ${selectedUnit.unit}`, name]}/><Bar dataKey="harvestedQuantity" name="Harvested" fill="#6b9b70" radius={[0, 4, 4, 0]} isAnimationActive={false}/><Bar dataKey="spoiledQuantity" name="Spoiled" fill="#c77b65" radius={[0, 4, 4, 0]} isAnimationActive={false}/></BarChart></ResponsiveContainer></div> : <div className="loss-chart-empty">Crop breakdown will appear when valid assessments can be linked to saved crop records.</div>}
      </article>

      <article className="loss-chart-card loss-history-card">
        <div className="loss-chart-heading"><div><h3>Assessment history</h3><p>Daily weighted loss percentage, calculated within each unit.</p></div></div>
        {loading ? <div className="loss-chart-empty">Loading assessment history…</div> : trendSeries.length ? <div className="loss-history-grid">{trendSeries.map((series) => <div className="loss-history-series" key={series.unitKey}><h4>Loss trend · {series.unit}</h4><div className="loss-chart-frame"><ResponsiveContainer width="100%" height="100%"><LineChart data={series.points} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" stroke="#e9eee9"/><XAxis dataKey="date" tickFormatter={dateLabel} minTickGap={22}/><YAxis unit="%" width={48}/><Tooltip labelFormatter={dateLabel} formatter={(value) => [`${percentageFormat.format(Number(value))}%`, 'Weighted loss']}/><Line type="monotone" dataKey="weightedLossPercentage" name="Weighted loss" stroke="#28644b" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false}/></LineChart></ResponsiveContainer></div></div>)}</div> : <div className="loss-chart-empty">A trend appears after valid assessments exist on at least two different dates.</div>}
      </article>
    </div>
  </section>;
}
