export function buildChartSeries(readings, field) {
  return (readings || [])
    .map((reading) => {
      const date = new Date(reading.observedAt);
      const numericValue = reading[field] == null ? null : Number(reading[field]);
      return {
        observedAt: Number.isNaN(date.getTime()) ? null : date,
        value: Number.isFinite(numericValue) ? numericValue : null,
        source: reading.source || 'manual',
        id: reading._id || `${reading.observedAt}-${field}`,
      };
    })
    .filter((point) => point.observedAt)
    .sort((a, b) => a.observedAt - b.observedAt);
}

export function latestFiniteReading(readings, field) {
  return [...(readings || [])].reverse().find((reading) => reading[field] != null && Number.isFinite(Number(reading[field]))) || null;
}
