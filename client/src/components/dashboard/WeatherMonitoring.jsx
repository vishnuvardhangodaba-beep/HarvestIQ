import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../services/api.js';
import { formatWeatherValue, validateLocationQuery, weatherDays, weatherDescription, weatherViewState } from '../../utils/weather.js';
import './WeatherMonitoring.css';

const DEFAULT_LOCATION = { name: 'Hyderabad', admin1: 'Telangana', country: 'India', countryCode: 'IN', latitude: 17.385, longitude: 78.4867 };
const errorText = (error) => error.response?.data?.message || 'Weather service could not be reached. Please retry.';

export default function WeatherMonitoring() {
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [weather, setWeather] = useState(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [searchError, setSearchError] = useState('');
  const days = useMemo(() => weatherDays(weather?.daily), [weather]);
  const viewState = weatherViewState({ loading, error, weather });

  const loadForecast = useCallback(async (selectedLocation, { quiet = false } = {}) => {
    if (!quiet) setLoading(true);
    setError('');
    try {
      const response = await api.get('/weather/forecast', { params: {
        latitude: selectedLocation.latitude, longitude: selectedLocation.longitude,
        name: selectedLocation.name, admin1: selectedLocation.admin1 || undefined,
        country: selectedLocation.country || undefined, countryCode: selectedLocation.countryCode || undefined,
      } });
      setWeather(response.data);
      setLocation(selectedLocation);
    } catch (failure) { setError(errorText(failure)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { queueMicrotask(() => { void loadForecast(DEFAULT_LOCATION); }); }, [loadForecast]);

  async function search(event) {
    event.preventDefault();
    const queryError = validateLocationQuery(query);
    if (queryError) { setSearchError(queryError); setResults([]); return; }
    setSearching(true); setSearchError(''); setResults([]);
    try {
      const response = await api.get('/weather/search', { params: { name: query.trim() } });
      setResults(response.data.results || []);
      if (!response.data.results?.length) setSearchError('No matching locations found. Try a city and region, such as “Hyderabad, Telangana”.');
    } catch (failure) { setSearchError(errorText(failure)); }
    finally { setSearching(false); }
  }

  function selectLocation(result) {
    const selected = { ...result, countryCode: result.countryCode || null };
    setResults([]); setQuery(''); setSearchError('');
    void loadForecast(selected);
  }

  const current = weather?.current;
  const placeLabel = [location.name, location.admin1, location.country].filter(Boolean).join(', ');
  return <section className="weather-monitoring" aria-labelledby="weather-title">
    <div className="weather-heading"><div><span className="eyebrow">LOCATION FORECAST · OPEN-METEO</span><h2 id="weather-title">Weather monitoring</h2><p>Forecast context for planning. This is not a farm or field sensor measurement.</p></div><button className="outline-button" onClick={() => loadForecast(location)} disabled={loading}>{loading ? 'Updating…' : '↻ Refresh weather'}</button></div>
    <form className="weather-search" onSubmit={search}>
      <label htmlFor="weather-location-search">Search another location</label>
      <div className="weather-search-row"><input id="weather-location-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="City or city, region" maxLength={100}/><button className="button" disabled={searching}>{searching ? 'Searching…' : 'Search locations'}</button></div>
      {searchError && <p className="weather-inline-error" role="alert">{searchError}</p>}
      {results.length > 0 && <ul className="weather-location-results" aria-label="Location results">{results.map((result, index) => <li key={result.id || `${result.name}-${result.latitude}-${index}`}><button type="button" onClick={() => selectLocation(result)}><b>{result.name}</b><span>{[result.admin1, result.country].filter(Boolean).join(', ')}</span></button></li>)}</ul>}
    </form>
    {error && <div className="alert error" role="alert">{error}<button onClick={() => loadForecast(location)}>Retry</button></div>}
    {viewState === 'loading' ? <div className="weather-state" role="status">Loading live weather forecast for {placeLabel}…</div> : viewState === 'error' || viewState === 'empty' ? <div className="weather-state"><h3>Weather forecast unavailable</h3><p>{viewState === 'error' ? 'The forecast request failed; no forecast values are shown.' : 'No weather data has been loaded.'}</p><button className="outline-button" onClick={() => loadForecast(location)}>Retry</button></div> : <>
      <div className="weather-current-card"><div className="weather-current-title"><div><span className="eyebrow">CURRENT CONDITIONS</span><h3>{placeLabel}</h3><p>Forecast timestamp: {current?.time || 'Unavailable'} · {weather.timezone}</p></div><div className="weather-condition"><strong>{formatWeatherValue(current?.temperature_2m)}°C</strong><span>{weatherDescription(current?.weather_code)}</span></div></div>
        <div className="weather-metrics"><div><span>Feels like</span><b>{formatWeatherValue(current?.apparent_temperature)}°C</b></div><div><span>Relative humidity</span><b>{formatWeatherValue(current?.relative_humidity_2m)}%</b></div><div><span>Precipitation</span><b>{formatWeatherValue(current?.precipitation, 1)} mm</b></div><div><span>Rain</span><b>{formatWeatherValue(current?.rain, 1)} mm</b></div><div><span>Wind speed</span><b>{formatWeatherValue(current?.wind_speed_10m, 1)} km/h</b></div></div>
      </div>
      <div className="weather-forecast-panel"><div className="weather-forecast-heading"><div><h3>7-day forecast</h3><p>Daily values are model forecasts for this location.</p></div><span>Reference ET₀ · mm/day</span></div>
        {days.length ? <div className="weather-days">{days.map((day) => <article className="weather-day" key={day.date}><b>{new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</b><span>{weatherDescription(day.weatherCode)}</span><strong>{formatWeatherValue(day.max)}° / {formatWeatherValue(day.min)}°C</strong><span>Rain chance {day.rainProbability == null ? '—' : `${formatWeatherValue(day.rainProbability)}%`}</span><span>Rain {formatWeatherValue(day.precipitation, 1)} mm</span><span>ET₀ {day.et0 == null ? '—' : `${formatWeatherValue(day.et0, 1)} mm`}</span></article>)}</div> : <div className="weather-state">Daily forecast details are unavailable for this response.</div>}
      </div>
      <div className="weather-meta"><span>Last retrieved {new Date(weather.retrievedAt).toLocaleString()}</span><span>Forecast data: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></span></div>
    </>}
  </section>;
}
