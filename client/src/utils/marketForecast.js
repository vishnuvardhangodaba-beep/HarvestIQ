export function buildForecastChartData(data) {
  if (!Array.isArray(data?.historical) || !Array.isArray(data?.forecast)) return [];
  if (!data.historical.length && !data.forecast.length) return [];
  const history = new Map(data.historical.map((point) => [point.date, point.price]));
  const forecast = new Map(data.forecast.map((point) => [point.date, point.price]));
  const firstDate = data.historical[0]?.date || data.forecast[0]?.date;
  const lastDate = data.forecast.at(-1)?.date || data.historical.at(-1)?.date;
  const day = new Date(`${firstDate}T00:00:00Z`);
  const end = new Date(`${lastDate}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || Number.isNaN(end.getTime()) || day > end) return [];
  const points = [];
  while (day <= end) {
    const date = day.toISOString().slice(0, 10);
    points.push({ date, historicalPrice: history.get(date) ?? null, forecastPrice: forecast.get(date) ?? null });
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return points;
}
