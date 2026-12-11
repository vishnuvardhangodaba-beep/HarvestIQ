'use strict';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const currentFields = ['temperature_2m', 'relative_humidity_2m', 'apparent_temperature', 'precipitation', 'rain', 'weather_code', 'wind_speed_10m'];
const dailyFields = ['weather_code', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_probability_max', 'precipitation_sum', 'et0_fao_evapotranspiration'];

function createWeatherService({ fetchImpl = fetch, timeoutMs = 8000, ttlMs = CACHE_TTL_MS, now = Date.now } = {}) {
  const cache = new Map();
  let latestWeather = null;

  function cached(key) {
    const entry = cache.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= now()) { cache.delete(key); return null; }
    return entry.value;
  }
  function store(key, value) {
    if (cache.size >= MAX_CACHE_ENTRIES) {
      for (const [entryKey, entry] of cache) if (entry.expiresAt <= now()) cache.delete(entryKey);
      while (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
    }
    cache.set(key, { value, expiresAt: now() + ttlMs });
  }
  async function request(url, serviceName) {
    let response;
    try { response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) }); }
    catch (error) {
      const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      const failure = new Error(timeout ? `${serviceName} request timed out.` : `${serviceName} is unavailable.`);
      failure.statusCode = timeout ? 504 : 502;
      throw failure;
    }
    if (!response.ok) {
      const failure = new Error(`${serviceName} returned an error (HTTP ${response.status}).`);
      failure.statusCode = 502;
      throw failure;
    }
    try { return await response.json(); }
    catch {
      const failure = new Error(`${serviceName} returned an unreadable response.`);
      failure.statusCode = 502;
      throw failure;
    }
  }

  async function searchLocations(name) {
    const normalizedName = name.trim().replace(/\s+/g, ' ');
    const key = `search:${normalizedName.toLocaleLowerCase()}`;
    const existing = cached(key);
    if (existing) return existing;
    const url = new URL(GEOCODING_URL);
    url.search = new URLSearchParams({ name: normalizedName, count: '8', language: 'en', format: 'json' });
    const data = await request(url, 'Open-Meteo geocoding service');
    if (data.error) {
      const failure = new Error('Open-Meteo could not search for that location.');
      failure.statusCode = 400;
      throw failure;
    }
    const results = (Array.isArray(data.results) ? data.results : []).filter((item) => Number.isFinite(item.latitude) && item.latitude >= -90 && item.latitude <= 90 && Number.isFinite(item.longitude) && item.longitude >= -180 && item.longitude <= 180).map((item) => ({
      id: item.id ?? null,
      name: item.name,
      admin1: item.admin1 ?? null,
      country: item.country ?? null,
      countryCode: item.country_code ?? null,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone ?? null,
    }));
    store(key, results);
    return results;
  }

  async function getForecast({ latitude, longitude, location }) {
    const lat = Number(latitude); const lon = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      const failure = new Error('Latitude must be between -90 and 90 and longitude between -180 and 180.');
      failure.statusCode = 400;
      throw failure;
    }
    const key = `forecast:${lat.toFixed(4)}:${lon.toFixed(4)}`;
    const existing = cached(key);
    if (existing) {
      const reused = { ...existing, location: location || existing.location };
      const cacheEntry = cache.get(key);
      cache.set(key, { ...cacheEntry, value: reused });
      latestWeather = reused;
      return reused;
    }
    const url = new URL(FORECAST_URL);
    url.search = new URLSearchParams({
      latitude: String(lat), longitude: String(lon), current: currentFields.join(','), daily: dailyFields.join(','), timezone: 'auto', forecast_days: '7',
    });
    const data = await request(url, 'Open-Meteo forecast service');
    if (!data.current || !data.daily || !Array.isArray(data.daily.time)) {
      const failure = new Error('Open-Meteo returned incomplete forecast data for this location.');
      failure.statusCode = 502;
      throw failure;
    }
    const result = {
      source: 'Open-Meteo forecast',
      location: location || { name: 'Selected location', latitude: lat, longitude: lon },
      latitude: lat,
      longitude: lon,
      timezone: data.timezone || 'auto',
      retrievedAt: new Date(now()).toISOString(),
      current: { time: data.current.time ?? null, temperature_2m: data.current.temperature_2m ?? null, relative_humidity_2m: data.current.relative_humidity_2m ?? null, apparent_temperature: data.current.apparent_temperature ?? null, precipitation: data.current.precipitation ?? null, rain: data.current.rain ?? null, weather_code: data.current.weather_code ?? null, wind_speed_10m: data.current.wind_speed_10m ?? null, units: data.current_units || {} },
      daily: { time: data.daily.time, weather_code: data.daily.weather_code || [], temperature_2m_max: data.daily.temperature_2m_max || [], temperature_2m_min: data.daily.temperature_2m_min || [], precipitation_probability_max: data.daily.precipitation_probability_max || [], precipitation_sum: data.daily.precipitation_sum || [], et0_fao_evapotranspiration: data.daily.et0_fao_evapotranspiration || [], units: data.daily_units || {} },
    };
    store(key, result);
    latestWeather = result;
    return result;
  }

  function getLatestWeather() {
    if (!latestWeather) return null;
    const entry = cache.get(`forecast:${latestWeather.latitude.toFixed(4)}:${latestWeather.longitude.toFixed(4)}`);
    return entry && entry.expiresAt > now() ? latestWeather : null;
  }
  return { searchLocations, getForecast, getLatestWeather, clearCache: () => { cache.clear(); latestWeather = null; } };
}

const weatherService = createWeatherService();
module.exports = { createWeatherService, weatherService, CACHE_TTL_MS, currentFields, dailyFields };
