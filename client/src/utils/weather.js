export function weatherDescription(code) {
  if (code === null || code === undefined || code === '') return 'Conditions unavailable';
  if (!Number.isFinite(Number(code))) return 'Conditions unavailable';
  const value = Number(code);
  if (value === 0) return 'Clear sky';
  if (value === 1) return 'Mainly clear';
  if (value === 2) return 'Partly cloudy';
  if (value === 3) return 'Overcast';
  if ([45, 48].includes(value)) return 'Fog';
  if ([51, 53, 55, 56, 57].includes(value)) return 'Drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(value)) return 'Rain';
  if ([71, 73, 75, 77, 85, 86].includes(value)) return 'Snow';
  if ([95, 96, 99].includes(value)) return 'Thunderstorm';
  return 'Conditions unavailable';
}

export function weatherDays(daily) {
  if (!daily || !Array.isArray(daily.time)) return [];
  return daily.time.map((date, index) => ({
    date,
    weatherCode: daily.weather_code?.[index] ?? null,
    min: daily.temperature_2m_min?.[index] ?? null,
    max: daily.temperature_2m_max?.[index] ?? null,
    rainProbability: daily.precipitation_probability_max?.[index] ?? null,
    precipitation: daily.precipitation_sum?.[index] ?? null,
    et0: daily.et0_fao_evapotranspiration?.[index] ?? null,
  }));
}

export function formatWeatherValue(value, digits = 0) {
  if (value === null || value === undefined || value === '') return '—';
  return Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : '—';
}

export function validateLocationQuery(query) {
  return typeof query === 'string' && query.trim().length >= 2 ? '' : 'Enter at least two characters to search.';
}

export function weatherViewState({ loading, error, weather }) {
  if (loading && !weather) return 'loading';
  if (!weather && error) return 'error';
  if (!weather) return 'empty';
  return 'ready';
}
