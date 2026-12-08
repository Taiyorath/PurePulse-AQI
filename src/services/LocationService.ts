/**
 * LocationService.ts
 * Multi-provider Real-Time AQI & Geolocation Engine:
 *   1. Primary: OpenWeather Air Pollution API (current + 4-day hourly forecast + history + weather + geocoding)
 *   2. Fallback: Open-Meteo Air Quality + Weather API & Nominatim (free, real-time global coverage)
 *   3. Tertiary: WAQI station feed
 *   4. Computes both OpenWeather 1–5 Index (Good..Very Poor) and US EPA 0–500 AQI
 */

import {
  fetchOpenWeatherCurrent,
  fetchOpenWeatherForecast,
  fetchOpenWeatherHistory,
  fetchOpenWeatherWeather,
  geocodeCityOpenWeather,
  reverseGeocodeOpenWeather,
  computeOWMIndexFromComponents,
  computeUSAQIFromComponents,
  getDominantPollutantFromComponents,
  getOWMScaleInfo,
  hasOpenWeatherApiKey,
  type OWMComponents,
} from './OpenWeatherService';

const WAQI_TOKEN = import.meta.env.VITE_AQICN_API_TOKEN || 'bd45be6b79cfe3e4d6ebafa0f1c815a31131fa1d';
const WAQI_BASE = 'https://api.waqi.info';

export const KNOWN_CITIES: Record<string, { lat: number; lon: number; display: string }> = {
  mysuru: { lat: 12.2958, lon: 76.645, display: 'Mysuru, Karnataka' },
  mysore: { lat: 12.2958, lon: 76.645, display: 'Mysuru, Karnataka' },
  bangalore: { lat: 12.9716, lon: 77.5946, display: 'Bengaluru, Karnataka' },
  bengaluru: { lat: 12.9716, lon: 77.5946, display: 'Bengaluru, Karnataka' },
  delhi: { lat: 28.6139, lon: 77.209, display: 'Delhi, India' },
  mumbai: { lat: 19.076, lon: 72.8777, display: 'Mumbai, Maharashtra' },
  chennai: { lat: 13.0827, lon: 80.2707, display: 'Chennai, Tamil Nadu' },
  hyderabad: { lat: 17.385, lon: 78.4867, display: 'Hyderabad, Telangana' },
  kolkata: { lat: 22.5726, lon: 88.3639, display: 'Kolkata, West Bengal' },
  pune: { lat: 18.5204, lon: 73.8567, display: 'Pune, Maharashtra' },
  jaipur: { lat: 26.9124, lon: 75.7873, display: 'Jaipur, Rajasthan' },
};

export interface HourlyForecastPoint {
  dt: number;
  aqi: number;
  owmIndex: 1 | 2 | 3 | 4 | 5;
  pm25: number;
  pm10: number;
}

export interface HistoricalPoint {
  dt: number;
  aqi: number;
  owmIndex: 1 | 2 | 3 | 4 | 5;
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  co: number;
  o3: number;
  no: number;
  nh3: number;
}

export interface AQIStation {
  aqi: number; // US EPA 0–500 scale for gauges/alerts
  owmIndex: 1 | 2 | 3 | 4 | 5;
  owmLabel: 'Good' | 'Fair' | 'Moderate' | 'Poor' | 'Very Poor';
  city: string;
  stationName: string;
  dominentPollutant: string;
  time: string;
  pm25: number | null;
  pm10: number | null;
  o3: number | null;
  no2: number | null;
  so2: number | null;
  co: number | null;
  no: number | null;
  nh3: number | null;
  humidity: number | null;
  temperature: number | null;
  pressure: number | null;
  wind: number | null;
  forecast7d: number[];
  hourlyForecast: HourlyForecastPoint[];
  lat: number | null;
  lon: number | null;
  source?: 'openweather' | 'open-meteo' | 'waqi';
}

export type LocationMethod = 'gps' | 'manual' | 'cached' | 'unknown';

export interface LocationResult {
  city: string;
  displayCity: string;
  method: LocationMethod;
  lat?: number;
  lon?: number;
}

function round1(val: number | null | undefined): number | null {
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  return Math.round(val * 10) / 10;
}

// ─────────────────────────────────────────────────────────────────────────────
// OpenWeather Air Pollution + 4-Day Forecast + Weather Fetcher
// ─────────────────────────────────────────────────────────────────────────────
export async function fetchAQIByOpenWeather(
  lat: number,
  lon: number,
  cityName: string
): Promise<AQIStation | null> {
  if (!hasOpenWeatherApiKey()) return null;

  const [currentRes, forecastRes, weatherRes] = await Promise.all([
    fetchOpenWeatherCurrent(lat, lon),
    fetchOpenWeatherForecast(lat, lon),
    fetchOpenWeatherWeather(lat, lon),
  ]);

  if (!currentRes || !currentRes.list.length) return null;

  const entry = currentRes.list[0];
  const comp: OWMComponents = entry.components;
  const owmIndex = (entry.main?.aqi || computeOWMIndexFromComponents(comp)) as 1 | 2 | 3 | 4 | 5;
  const scale = getOWMScaleInfo(owmIndex);
  const usAqi = computeUSAQIFromComponents(comp);
  const dominant = getDominantPollutantFromComponents(comp);

  // Build 4-day hourly forecast points + daily averages
  const hourlyForecast: HourlyForecastPoint[] = (forecastRes?.list || []).map((item) => ({
    dt: item.dt,
    aqi: computeUSAQIFromComponents(item.components),
    owmIndex: item.main.aqi,
    pm25: Math.round((item.components.pm2_5 ?? 0) * 10) / 10,
    pm10: Math.round((item.components.pm10 ?? 0) * 10) / 10,
  }));

  const forecast7d: number[] = [];
  if (hourlyForecast.length > 0) {
    // Group into 24-hour blocks (4 days from OpenWeather)
    for (let d = 0; d < 4; d++) {
      const slice = hourlyForecast.slice(d * 24, (d + 1) * 24);
      if (slice.length > 0) {
        const avg = Math.round(slice.reduce((s, p) => s + p.aqi, 0) / slice.length);
        forecast7d.push(avg);
      }
    }
  }
  if (forecast7d.length === 0) {
    forecast7d.push(usAqi);
  }

  return {
    aqi: usAqi,
    owmIndex,
    owmLabel: scale.label,
    city: cityName,
    stationName: `${cityName} · OpenWeather`,
    dominentPollutant: dominant,
    time: new Date(entry.dt * 1000).toISOString(),
    pm25: round1(comp.pm2_5),
    pm10: round1(comp.pm10),
    o3: round1(comp.o3),
    no2: round1(comp.no2),
    so2: round1(comp.so2),
    co: round1(comp.co),
    no: round1(comp.no),
    nh3: round1(comp.nh3),
    humidity: weatherRes?.humidity ?? null,
    temperature: weatherRes?.temperature ?? null,
    pressure: weatherRes?.pressure ?? null,
    wind: weatherRes?.wind ?? null,
    forecast7d,
    hourlyForecast,
    lat,
    lon,
    source: 'openweather',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Open-Meteo Air Quality + Real Weather Fallback (Free, Global)
// ─────────────────────────────────────────────────────────────────────────────
export async function fetchAQIByOpenMeteo(
  lat: number,
  lon: number,
  cityName: string
): Promise<AQIStation | null> {
  try {
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,us_aqi&hourly=us_aqi,pm2_5,pm10&forecast_days=7&timeformat=unixtime`;
    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m`;

    const [aqRes, wxRes] = await Promise.all([
      fetch(aqUrl),
      fetch(wxUrl).catch(() => null),
    ]);
    const json = await aqRes.json();
    const wxJson = wxRes && wxRes.ok ? await wxRes.json().catch(() => null) : null;

    if (!json || !json.current) return null;

    const c = json.current;
    const hourlyTimes: number[] = json.hourly?.time || [];
    const hourlyAqi: number[] = json.hourly?.us_aqi || [];
    const hourlyPm25: number[] = json.hourly?.pm2_5 || [];
    const hourlyPm10: number[] = json.hourly?.pm10 || [];

    const nowUnix = Math.floor(Date.now() / 1000);
    const hourlyForecast: HourlyForecastPoint[] = [];
    for (let i = 0; i < hourlyTimes.length && hourlyForecast.length < 96; i++) {
      if (hourlyTimes[i] >= nowUnix - 3600) {
        const pm25Val = hourlyPm25[i] ?? c.pm2_5 ?? 0;
        const pm10Val = hourlyPm10[i] ?? c.pm10 ?? 0;
        const idx = computeOWMIndexFromComponents({ pm2_5: pm25Val, pm10: pm10Val });
        hourlyForecast.push({
          dt: hourlyTimes[i],
          aqi: Math.round(hourlyAqi[i] ?? c.us_aqi ?? 50),
          owmIndex: idx,
          pm25: Math.round(pm25Val * 10) / 10,
          pm10: Math.round(pm10Val * 10) / 10,
        });
      }
    }

    const forecast7d: number[] = [];
    for (let i = 0; i < 7; i++) {
      const block = hourlyAqi.slice(i * 24, (i + 1) * 24).filter((v) => typeof v === 'number');
      if (block.length > 0) {
        forecast7d.push(Math.round(block.reduce((a, b) => a + b, 0) / block.length));
      }
    }

    const owmComponents: Partial<OWMComponents> = {
      pm2_5: c.pm2_5 ?? 0,
      pm10: c.pm10 ?? 0,
      no2: c.nitrogen_dioxide ?? 0,
      o3: c.ozone ?? 0,
      so2: c.sulphur_dioxide ?? 0,
      co: c.carbon_monoxide ?? 0,
    };
    const owmIndex = computeOWMIndexFromComponents(owmComponents);
    const scale = getOWMScaleInfo(owmIndex);
    const wxCurrent = wxJson?.current;

    return {
      aqi: Math.round(c.us_aqi || computeUSAQIFromComponents(owmComponents)),
      owmIndex,
      owmLabel: scale.label,
      city: cityName,
      stationName: `${cityName} · Live Sensor Grid`,
      dominentPollutant: getDominantPollutantFromComponents(owmComponents),
      time: new Date().toISOString(),
      pm25: round1(c.pm2_5),
      pm10: round1(c.pm10),
      o3: round1(c.ozone),
      no2: round1(c.nitrogen_dioxide),
      so2: round1(c.sulphur_dioxide),
      co: round1(c.carbon_monoxide),
      no: null,
      nh3: null,
      humidity: wxCurrent?.relative_humidity_2m !== undefined ? Math.round(wxCurrent.relative_humidity_2m) : null,
      temperature: wxCurrent?.temperature_2m !== undefined ? Math.round(wxCurrent.temperature_2m * 10) / 10 : null,
      pressure: wxCurrent?.surface_pressure !== undefined ? Math.round(wxCurrent.surface_pressure) : null,
      wind: wxCurrent?.wind_speed_10m !== undefined ? Math.round(wxCurrent.wind_speed_10m * 10) / 10 : null,
      forecast7d,
      hourlyForecast,
      lat,
      lon,
      source: 'open-meteo',
    };
  } catch (err) {
    console.error('Open-Meteo AQI fetch failed:', err);
    return null;
  }
}

/**
 * Unified coordinate-based AQI lookup:
 * OpenWeather (when key configured) -> Open-Meteo -> null
 */
export async function fetchAQIByCoords(
  lat: number,
  lon: number,
  cityName: string
): Promise<AQIStation | null> {
  const owm = await fetchAQIByOpenWeather(lat, lon, cityName);
  if (owm) return owm;
  return fetchAQIByOpenMeteo(lat, lon, cityName);
}

/**
 * Historical air pollution data fetcher (OpenWeather /air_pollution/history -> Open-Meteo past_days fallback)
 */
export async function fetchHistoricalAQIByCoords(
  lat: number,
  lon: number,
  hoursBack = 48
): Promise<HistoricalPoint[]> {
  const endUnix = Math.floor(Date.now() / 1000);
  const startUnix = endUnix - hoursBack * 3600;

  // 1. Try OpenWeather Historical API
  const owmHist = await fetchOpenWeatherHistory(lat, lon, startUnix, endUnix);
  if (owmHist && owmHist.list.length > 0) {
    return owmHist.list.map((item) => ({
      dt: item.dt,
      aqi: computeUSAQIFromComponents(item.components),
      owmIndex: item.main.aqi,
      pm25: Math.round((item.components.pm2_5 ?? 0) * 10) / 10,
      pm10: Math.round((item.components.pm10 ?? 0) * 10) / 10,
      no2: Math.round((item.components.no2 ?? 0) * 10) / 10,
      so2: Math.round((item.components.so2 ?? 0) * 10) / 10,
      co: Math.round((item.components.co ?? 0) * 10) / 10,
      o3: Math.round((item.components.o3 ?? 0) * 10) / 10,
      no: Math.round((item.components.no ?? 0) * 10) / 10,
      nh3: Math.round((item.components.nh3 ?? 0) * 10) / 10,
    }));
  }

  // 2. Fallback: Open-Meteo past_days
  try {
    const pastDays = Math.min(92, Math.max(2, Math.ceil(hoursBack / 24)));
    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,us_aqi&past_days=${pastDays}&forecast_days=1&timeformat=unixtime`;
    const res = await fetch(url);
    const json = await res.json();
    const times: number[] = json.hourly?.time || [];
    const points: HistoricalPoint[] = [];
    for (let i = 0; i < times.length; i++) {
      if (times[i] >= startUnix && times[i] <= endUnix) {
        const pm25 = json.hourly.pm2_5?.[i] ?? 0;
        const pm10 = json.hourly.pm10?.[i] ?? 0;
        const no2 = json.hourly.nitrogen_dioxide?.[i] ?? 0;
        const o3 = json.hourly.ozone?.[i] ?? 0;
        const so2 = json.hourly.sulphur_dioxide?.[i] ?? 0;
        const co = json.hourly.carbon_monoxide?.[i] ?? 0;
        const aqi = Math.round(json.hourly.us_aqi?.[i] ?? computeUSAQIFromComponents({ pm2_5: pm25, pm10 }));
        points.push({
          dt: times[i],
          aqi,
          owmIndex: computeOWMIndexFromComponents({ pm2_5: pm25, pm10, no2, o3, so2, co }),
          pm25: Math.round(pm25 * 10) / 10,
          pm10: Math.round(pm10 * 10) / 10,
          no2: Math.round(no2 * 10) / 10,
          so2: Math.round(so2 * 10) / 10,
          co: Math.round(co * 10) / 10,
          o3: Math.round(o3 * 10) / 10,
          no: 0,
          nh3: 0,
        });
      }
    }
    return points;
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Geocode City Name -> { lat, lon, displayCity }
// ─────────────────────────────────────────────────────────────────────────────
export async function geocodeCity(cityName: string): Promise<{
  lat: number;
  lon: number;
  city: string;
  displayCity: string;
} | null> {
  const cleaned = cityName.trim();
  if (!cleaned) return null;

  const known = KNOWN_CITIES[cleaned.toLowerCase()];
  if (known) {
    return { lat: known.lat, lon: known.lon, city: cleaned, displayCity: known.display };
  }

  // 1. Try OpenWeather Geocoding API
  const owmGeo = await geocodeCityOpenWeather(cleaned);
  if (owmGeo.length > 0) {
    const p = owmGeo[0];
    const extra = [p.state, p.country].filter(Boolean).join(', ');
    return {
      lat: p.lat,
      lon: p.lon,
      city: p.name || cleaned,
      displayCity: extra ? `${p.name}, ${extra}` : p.name,
    };
  }

  // 2. Try Open-Meteo Geocoding API (fast, reliable, CORS-friendly)
  try {
    const omRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleaned)}&count=1&language=en&format=json`
    );
    const omJson = await omRes.json();
    if (Array.isArray(omJson.results) && omJson.results.length > 0) {
      const r = omJson.results[0];
      const extra = [r.admin1, r.country].filter(Boolean).join(', ');
      return {
        lat: r.latitude,
        lon: r.longitude,
        city: r.name || cleaned,
        displayCity: extra ? `${r.name}, ${extra}` : r.name,
      };
    }
  } catch {
    // Open-Meteo geocoding unavailable
  }

  // 3. Fallback to Nominatim
  try {
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cleaned)}&limit=1`,
      { headers: { 'Accept-Language': 'en-US,en' } }
    );
    const geoJson = await geoRes.json();
    if (Array.isArray(geoJson) && geoJson.length > 0) {
      return {
        lat: parseFloat(geoJson[0].lat),
        lon: parseFloat(geoJson[0].lon),
        city: cleaned,
        displayCity: geoJson[0].display_name?.split(',').slice(0, 2).join(', ') || cleaned,
      };
    }
  } catch {
    // Nominatim geocoding unavailable
  }

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Robust City AQI Lookup (Geocode -> OpenWeather / Open-Meteo -> WAQI)
// ─────────────────────────────────────────────────────────────────────────────
export async function fetchAQIForCity(cityName: string): Promise<AQIStation | null> {
  const geo = await geocodeCity(cityName);
  if (geo) {
    const data = await fetchAQIByCoords(geo.lat, geo.lon, geo.city);
    if (data) return data;
  }

  // Fallback to WAQI direct feed
  try {
    const res = await fetch(`${WAQI_BASE}/feed/${encodeURIComponent(cityName)}/?token=${WAQI_TOKEN}`);
    const json = await res.json();
    if (json.status === 'ok' && json.data) {
      return parseWAQI(json.data, cityName);
    }
  } catch {
    // WAQI fallback unavailable
  }

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Reverse geocoding (OpenWeather -> Nominatim)
// ─────────────────────────────────────────────────────────────────────────────
export async function reverseGeocode(lat: number, lon: number): Promise<{
  city: string;
  displayCity: string;
} | null> {
  const owm = await reverseGeocodeOpenWeather(lat, lon);
  if (owm) return owm;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
      { headers: { 'Accept-Language': 'en-US,en' } }
    );
    const json = await res.json();
    const addr = json.address || {};
    const city =
      addr.city || addr.town || addr.municipality || addr.village || addr.county || addr.state_district || 'Unknown Location';
    const state = addr.state || '';
    return {
      city,
      displayCity: state ? `${city}, ${state}` : city,
    };
  } catch {
    return null;
  }
}

export async function getGPSCoords(): Promise<{ lat: number; lon: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}

export async function checkGPSPermission(): Promise<PermissionState> {
  try {
    const result = await navigator.permissions.query({ name: 'geolocation' });
    return result.state;
  } catch {
    return 'prompt';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Full location resolution pipeline
// ─────────────────────────────────────────────────────────────────────────────
export async function resolveLocationAndAQI(): Promise<{
  location: LocationResult | null;
  aqi: AQIStation | null;
  permissionDenied: boolean;
}> {
  const cached = localStorage.getItem('pp_city');
  const cachedTs = localStorage.getItem('pp_city_ts');
  const CACHE_TTL = 30 * 60 * 1000;

  // 1. If user recently selected a city explicitly, honor it within TTL or try GPS
  if (cached && cachedTs && Date.now() - parseInt(cachedTs, 10) < CACHE_TTL) {
    const displayCity = localStorage.getItem('pp_city_display') || cached;
    const latStr = localStorage.getItem('pp_lat');
    const lngStr = localStorage.getItem('pp_lng');
    let aqi: AQIStation | null = null;
    if (latStr && lngStr) {
      aqi = await fetchAQIByCoords(parseFloat(latStr), parseFloat(lngStr), cached);
    }
    if (!aqi) {
      aqi = await fetchAQIForCity(cached);
    }
    if (aqi) {
      return {
        location: {
          city: cached,
          displayCity,
          method: 'cached',
          lat: aqi.lat ?? undefined,
          lon: aqi.lon ?? undefined,
        },
        aqi,
        permissionDenied: false,
      };
    }
  }

  // 2. Try GPS
  const permission = await checkGPSPermission();
  if (permission !== 'denied') {
    const coords = await getGPSCoords();
    if (coords) {
      const geo = await reverseGeocode(coords.lat, coords.lon);
      const cityName = geo?.city || 'My Location';
      const displayCity = geo?.displayCity || 'My GPS Location';

      const aqi =
        (await fetchAQIByCoords(coords.lat, coords.lon, cityName)) ||
        (await fetchAQIForCity(cityName));

      if (aqi) {
        const result: LocationResult = {
          city: cityName,
          displayCity,
          method: 'gps',
          lat: coords.lat,
          lon: coords.lon,
        };
        localStorage.setItem('pp_city', cityName);
        localStorage.setItem('pp_city_display', displayCity);
        localStorage.setItem('pp_lat', coords.lat.toString());
        localStorage.setItem('pp_lng', coords.lon.toString());
        localStorage.setItem('pp_city_ts', Date.now().toString());

        window.dispatchEvent(
          new CustomEvent('pp_location_changed', { detail: { city: cityName, lat: coords.lat, lon: coords.lon } })
        );

        return { location: result, aqi, permissionDenied: false };
      }
    }
  }

  // 3. Default fallback to Mysuru so dashboard always loads real data immediately
  const defaultGeo = KNOWN_CITIES.mysuru;
  const fallbackAqi = await fetchAQIByCoords(defaultGeo.lat, defaultGeo.lon, 'Mysuru');
  if (fallbackAqi) {
    localStorage.setItem('pp_city', 'Mysuru');
    localStorage.setItem('pp_city_display', defaultGeo.display);
    localStorage.setItem('pp_lat', defaultGeo.lat.toString());
    localStorage.setItem('pp_lng', defaultGeo.lon.toString());
    return {
      location: {
        city: 'Mysuru',
        displayCity: defaultGeo.display,
        method: 'cached',
        lat: defaultGeo.lat,
        lon: defaultGeo.lon,
      },
      aqi: fallbackAqi,
      permissionDenied: permission === 'denied',
    };
  }

  return { location: null, aqi: null, permissionDenied: permission === 'denied' };
}

// ─────────────────────────────────────────────────────────────────────────────
// Manual city lookup (search, Quick Cities, or modal)
// ─────────────────────────────────────────────────────────────────────────────
export async function lookupCity(cityName: string): Promise<{
  location: LocationResult;
  aqi: AQIStation | null;
}> {
  const geo = await geocodeCity(cityName);
  const lat = geo?.lat ?? 12.2958;
  const lon = geo?.lon ?? 76.645;
  const resolvedCity = geo?.city || cityName;
  const displayCity = geo?.displayCity || cityName;

  const aqi = (await fetchAQIByCoords(lat, lon, resolvedCity)) || (await fetchAQIForCity(cityName));
  const location: LocationResult = {
    city: resolvedCity,
    displayCity,
    method: 'manual',
    lat,
    lon,
  };

  localStorage.setItem('pp_city', resolvedCity);
  localStorage.setItem('pp_city_display', displayCity);
  localStorage.setItem('pp_lat', lat.toString());
  localStorage.setItem('pp_lng', lon.toString());
  localStorage.setItem('pp_city_ts', Date.now().toString());

  window.dispatchEvent(
    new CustomEvent('pp_location_changed', { detail: { city: resolvedCity, lat, lon } })
  );

  return { location, aqi };
}

// ─────────────────────────────────────────────────────────────────────────────
// Search stations & cities (OpenWeather Geo + Open-Meteo Geo + WAQI)
// ─────────────────────────────────────────────────────────────────────────────
export async function searchStations(query: string): Promise<Array<{
  name: string;
  aqi: string;
  uid: number;
}>> {
  if (!query.trim() || query.length < 2) return [];

  const results: Array<{ name: string; aqi: string; uid: number }> = [];
  const seen = new Set<string>();

  // 1. OpenWeather Geo search
  try {
    const owmPlaces = await geocodeCityOpenWeather(query);
    owmPlaces.forEach((p, idx) => {
      const label = [p.name, p.state, p.country].filter(Boolean).join(', ');
      if (label && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        results.push({ name: label, aqi: 'OWM', uid: 900000 + idx });
      }
    });
  } catch {
    // OpenWeather search unavailable
  }

  // 2. Open-Meteo Geo search
  try {
    const omRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`
    );
    const omJson = await omRes.json();
    if (Array.isArray(omJson.results)) {
      (omJson.results as Array<{ id?: number; name?: string; admin1?: string; country?: string }>).forEach((r, idx) => {
        const label = [r.name, r.admin1, r.country].filter(Boolean).join(', ');
        if (label && !seen.has(label.toLowerCase())) {
          seen.add(label.toLowerCase());
          results.push({ name: label, aqi: 'Live', uid: r.id || 800000 + idx });
        }
      });
    }
  } catch {
    // Open-Meteo search unavailable
  }

  // 3. WAQI station search
  try {
    const res = await fetch(`${WAQI_BASE}/search/?keyword=${encodeURIComponent(query)}&token=${WAQI_TOKEN}`);
    const json = await res.json();
    if (json.status === 'ok' && Array.isArray(json.data)) {
      (json.data as Array<{ station?: { name?: string }; aqi?: string | number; uid: number }>)
        .slice(0, 5)
        .forEach((item) => {
          const name = item.station?.name || 'Unknown';
          if (!seen.has(name.toLowerCase())) {
            seen.add(name.toLowerCase());
            results.push({
              name,
              aqi: String(item.aqi ?? '?'),
              uid: item.uid,
            });
          }
        });
    }
  } catch {
    // WAQI search unavailable
  }

  return results.slice(0, 8);
}

// ─────────────────────────────────────────────────────────────────────────────
// AQI utilities & Health Alerts
// ─────────────────────────────────────────────────────────────────────────────
export function getAQILevel(aqi: number) {
  if (aqi <= 50) return { label: 'Good', color: '#10B981', bg: '#ECFDF5' };
  if (aqi <= 100) return { label: 'Moderate', color: '#F59E0B', bg: '#FEF3C7' };
  if (aqi <= 150) return { label: 'Sensitive Groups', color: '#F97316', bg: '#FFF7ED' };
  if (aqi <= 200) return { label: 'Unhealthy', color: '#EF4444', bg: '#FEF2F2' };
  if (aqi <= 300) return { label: 'Very Unhealthy', color: '#8B5CF6', bg: '#F5F3FF' };
  return { label: 'Hazardous', color: '#DC2626', bg: '#FEF2F2' };
}

export function getPollutantLabel(key: string): string {
  const map: Record<string, string> = {
    pm25: 'Fine Particles (PM2.5)',
    pm10: 'Coarse Particles (PM10)',
    o3: 'Ozone (O₃)',
    no2: 'Nitrogen Dioxide (NO₂)',
    so2: 'Sulphur Dioxide (SO₂)',
    co: 'Carbon Monoxide (CO)',
    no: 'Nitrogen Monoxide (NO)',
    nh3: 'Ammonia (NH₃)',
  };
  return map[key] || key.toUpperCase();
}

export function getPollutantMax(key: string): number {
  // Aligned with OpenWeather Air Pollution API thresholds (μg/m³)
  const map: Record<string, number> = {
    pm25: 100,
    pm10: 250,
    o3: 220,
    no2: 240,
    so2: 400,
    co: 16000,
    no: 100,
    nh3: 200,
  };
  return map[key] || 300;
}

export function generateHealthAlert(aqi: number, profile: { healthCondition?: string; age?: number | string } | null) {
  const level = getAQILevel(aqi);
  const condition = (profile?.healthCondition || '').toLowerCase();
  const parsedAge = typeof profile?.age === 'number' ? profile.age : parseInt(String(profile?.age || ''), 10);
  const isAtRisk =
    condition.includes('asthma') ||
    condition.includes('copd') ||
    condition.includes('pcos') ||
    condition.includes('allerg') ||
    parsedAge > 60 ||
    parsedAge < 10;

  let message = '';
  let recommendations: string[] = [];

  if (aqi <= 50) {
    message = 'Air quality is good. Great conditions for outdoor activities.';
    recommendations = isAtRisk ? ['Carry inhaler if needed'] : ['Enjoy outdoor exercise'];
  } else if (aqi <= 100) {
    message = `Air is acceptable${isAtRisk ? ', though sensitive individuals should monitor symptoms' : ''}.`;
    recommendations = isAtRisk
      ? ['Monitor symptoms', 'Limit heavy exertion', 'Keep windows closed']
      : ['Sensitive groups should limit prolonged exertion'];
  } else if (aqi <= 150) {
    message = isAtRisk ? 'Unhealthy for your health profile. Take precautions.' : 'Sensitive groups should limit outdoor exertion.';
    recommendations = ['Wear N95 mask outdoors', 'Avoid peak traffic exercise', 'Keep windows closed', 'Use air purifier'];
  } else if (aqi <= 200) {
    message = 'Unhealthy for everyone. Avoid prolonged outdoor activities.';
    recommendations = ['Stay indoors', 'Wear N95 if going out', 'Run air purifier on high', 'Avoid physical exertion'];
  } else {
    message = 'Very unhealthy / hazardous air quality. Minimize all outdoor exposure.';
    recommendations = ['Stay indoors all day', 'Seal windows/doors', 'N95 mandatory outdoors', 'Emergency kit ready'];
  }

  return { level, message, recommendations };
}

interface WAQIPayload {
  aqi?: number | string;
  dominentpol?: string;
  time?: { s?: string };
  city?: { name?: string; geo?: [number, number] };
  iaqi?: Record<string, { v?: number } | undefined>;
  forecast?: { daily?: { pm25?: Array<{ avg?: number }> } };
}

function parseWAQI(data: WAQIPayload, fallbackCity: string): AQIStation {
  const iaqi = data.iaqi || {};
  const forecast = data.forecast?.daily?.pm25 || [];
  const forecast7d = forecast.slice(0, 7).map((d) => d.avg ?? 0);
  const aqiVal = typeof data.aqi === 'number' ? data.aqi : parseInt(String(data.aqi || 0), 10) || 0;
  const owmIndex = computeOWMIndexFromComponents({
    pm2_5: iaqi.pm25?.v ?? 0,
    pm10: iaqi.pm10?.v ?? 0,
    o3: iaqi.o3?.v ?? 0,
    no2: iaqi.no2?.v ?? 0,
    so2: iaqi.so2?.v ?? 0,
    co: iaqi.co?.v ?? 0,
  });

  return {
    aqi: aqiVal,
    owmIndex,
    owmLabel: getOWMScaleInfo(owmIndex).label,
    city: data.city?.name || fallbackCity,
    stationName: data.city?.name || fallbackCity,
    dominentPollutant: data.dominentpol || 'pm25',
    time: data.time?.s || new Date().toISOString(),
    pm25: iaqi.pm25?.v ?? null,
    pm10: iaqi.pm10?.v ?? null,
    o3: iaqi.o3?.v ?? null,
    no2: iaqi.no2?.v ?? null,
    so2: iaqi.so2?.v ?? null,
    co: iaqi.co?.v ?? null,
    no: null,
    nh3: null,
    humidity: iaqi.h?.v ?? null,
    temperature: iaqi.t?.v ?? null,
    pressure: iaqi.p?.v ?? null,
    wind: iaqi.w?.v ?? null,
    forecast7d,
    hourlyForecast: [],
    lat: data.city?.geo?.[0] ?? null,
    lon: data.city?.geo?.[1] ?? null,
    source: 'waqi',
  };
}
