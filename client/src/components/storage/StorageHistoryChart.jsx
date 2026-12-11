import { Line, LineChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function StorageHistoryChart({ title, unit, color, data, emptyMessage }) {
  return <section className="storage-chart-card">
    <div className="storage-chart-heading"><h3>{title}</h3><span>{unit}</span></div>
    {data.some((point) => point.value !== null) ? <div className="storage-chart-frame">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e9eee9" />
          <XAxis dataKey="observedAt" tickFormatter={(value) => new Date(value).toLocaleDateString()} minTickGap={24} />
          <YAxis unit={unit} width={48} />
          <Tooltip labelFormatter={(value) => new Date(value).toLocaleString()} content={({ active, payload, label }) => active && payload?.length ? <div className="storage-chart-tooltip"><b>{new Date(label).toLocaleString()}</b><span>{title}: {payload[0].value == null ? 'No valid reading' : `${payload[0].value} ${unit}`}</span>{payload[0].payload.source === 'simulated' ? <b className="simulated-badge">SIMULATED</b> : <small>Source: {payload[0].payload.source}</small>}</div> : null} />
          <Legend formatter={() => title} />
          <Line type="monotone" dataKey="value" name={title} stroke={color} strokeWidth={2} dot={(props) => <circle cx={props.cx} cy={props.cy} r={props.payload?.source === 'simulated' ? 4 : 3} fill={props.payload?.source === 'simulated' ? '#b8862d' : color} stroke="#fff" strokeWidth={1.5} />} connectNulls={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div> : <div className="storage-chart-empty">{emptyMessage}</div>}
    <p className="storage-chart-note">SIMULATED points are illustrative only; gaps and missing values are not filled.</p>
  </section>;
}
