/**
 * OpenWeatherService.ts
 * Complete implementation of OpenWeather Air Pollution, Geocoding & Current Weather APIs:
 *   - Current:  https://api.openweathermap.org/data/2.5/air_pollution?lat={lat}&lon={lon}&appid={key}
 *   - Forecast: https://api.openweathermap.org/data/2.5/air_pollution/forecast?lat={lat}&lon={lon}&appid={key}
 *   - History:  https://api.openweathermap.org/data/2.5/air_pollution/history?lat={lat}&lon={lon}&start={start}&end={end}&appid={key}
 *   - Geocode:  https://api.openweathermap.org/geo/1.0/direct & /geo/1.0/reverse
 *   - Weather:  https://api.openweathermap.org/data/2.5/weather
 */

const OWM_BASE = 'https://api.openweathermap.org';
const OWM_STORAGE_KEY = 'pp_owm_api_key';

// Minimum historical timestamp supported by OpenWeather (27 Nov 2020 00:00:00 UTC)
export const OWM_MIN_HISTORY_UNIX = 1606435200;

export interface OWMComponents {
  co: number;    // μg/m³
  no: number;    // μg/m³
  no2: number;   // μg/m³
  o3: number;    // μg/m³
  so2: number;   // μg/m³
  pm2_5: number; // μg/m³
  pm10: number;  // μg/m³
  nh3: number;   // μg/m³
}

export interface OWMListItem {
  dt: number;
  main: {
    aqi: 1 | 2 | 3 | 4 | 5;
  };
  components: OWMComponents;
}

export interface OWMAirPollutionResponse {
  coord: { lon: number; lat: number } | [number, number];
  list: OWMListItem[];
}

export interface OWMScaleInfo {
  index: 1 | 2 | 3 | 4 | 5;
  label: 'Good' | 'Fair' | 'Moderate' | 'Poor' | 'Very Poor';
  color: string;
  badgeClass: string;
}

export function getOpenWeatherApiKey(): string {
  const local = typeof window !== 'undefined' ? localStorage.getItem(OWM_STORAGE_KEY) : '';
  const envKey = import.meta.env.VITE_OPENWEATHER_API_KEY || '';
  return (local || envKey || '').trim();
}

export function setOpenWeatherApiKey(key: string): void {
  if (typeof window !== 'undefined') {
    const cleaned = key.trim();
    if (cleaned) {
      localStorage.setItem(OWM_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(OWM_STORAGE_KEY);
    }
    window.dispatchEvent(new CustomEvent('pp_owm_key_changed', { detail: { hasKey: !!cleaned } }));
  }
}

export function hasOpenWeatherApiKey(): boolean {
  return getOpenWeatherApiKey().length > 0;
}

/**
 * Exact OpenWeather 1–5 Air Quality Index scale metadata
 */
export function getOWMScaleInfo(index: number): OWMScaleInfo {
  switch (Math.round(index)) {
    case 1:
      return { index: 1, label: 'Good', color: '#10B981', badgeClass: 'badge-green' };
    case 2:
      return { index: 2, label: 'Fair', color: '#84CC16', badgeClass: 'badge-cyan' };
    case 3:
      return { index: 3, label: 'Moderate', color: '#F59E0B', badgeClass: 'badge-yellow' };
    case 4:
      return { index: 4, label: 'Poor', color: '#F97316', badgeClass: 'badge-orange' };
    default:
      return { index: 5, label: 'Very Poor', color: '#EF4444', badgeClass: 'badge-red' };
  }
}

/**
 * Compute OpenWeather 1–5 AQI index directly from pollutant concentrations (μg/m³)
 * per the official OpenWeather scale table.
 */
export function computeOWMIndexFromComponents(c: Partial<OWMComponents>): 1 | 2 | 3 | 4 | 5 {
  const so2 = c.so2 ?? 0;
  const no2 = c.no2 ?? 0;
  const pm10 = c.pm10 ?? 0;
  const pm25 = c.pm2_5 ?? 0;
  const o3 = c.o3 ?? 0;
  const co = c.co ?? 0;

  if (so2 >= 350 || no2 >= 200 || pm10 >= 200 || pm25 >= 75 || o3 >= 180 || co >= 15400) return 5;
  if (so2 >= 250 || no2 >= 150 || pm10 >= 100 || pm25 >= 50 || o3 >= 140 || co >= 12400) return 4;
  if (so2 >= 80 || no2 >= 70 || pm10 >= 50 || pm25 >= 25 || o3 >= 100 || co >= 9400) return 3;
  if (so2 >= 20 || no2 >= 40 || pm10 >= 20 || pm25 >= 10 || o3 >= 60 || co >= 4400) return 2;
  return 1;
}

/**
 * Convert PM2.5 (μg/m³) and PM10 (μg/m³) concentrations into standard 0–500 US EPA AQI
 */
function calcSubIndex(val: number, breakpoints: Array<[number, number, number, number]>): number {
  for (const [cLow, cHigh, iLow, iHigh] of breakpoints) {
    if (val <= cHigh) {
      return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (val - cLow) + iLow);
    }
  }
  return 500;
}

export function computeUSAQIFromComponents(c: Partial<OWMComponents>): number {
  const pm25 = Math.max(0, c.pm2_5 ?? 0);
  const pm10 = Math.max(0, c.pm10 ?? 0);

  const pm25Breakpoints: Array<[number, number, number, number]> = [
    [0, 12.0, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 500.4, 301, 500],
  ];

  const pm10Breakpoints: Array<[number, number, number, number]> = [
    [0, 54, 0, 50],
    [55, 154, 51, 100],
    [155, 254, 101, 150],
    [255, 354, 151, 200],
    [355, 424, 201, 300],
    [425, 604, 301, 500],
  ];

  const aqi25 = calcSubIndex(pm25, pm25Breakpoints);
  const aqi10 = calcSubIndex(pm10, pm10Breakpoints);
  return Math.max(aqi25, aqi10, 1);
}

export function getDominantPollutantFromComponents(c: Partial<OWMComponents>): string {
  const ratios: Array<[string, number]> = [
    ['pm25', (c.pm2_5 ?? 0) / 75],
    ['pm10', (c.pm10 ?? 0) / 200],
    ['o3', (c.o3 ?? 0) / 180],
    ['no2', (c.no2 ?? 0) / 200],
    ['so2', (c.so2 ?? 0) / 350],
    ['co', (c.co ?? 0) / 15400],
  ];
  ratios.sort((a, b) => b[1] - a[1]);
  return ratios[0][0];
}

// ── Current Air Pollution ────────────────────────────────────────────────────
export async function fetchOpenWeatherCurrent(
  lat: number,
  lon: number,
  apiKey = getOpenWeatherApiKey()
): Promise<OWMAirPollutionResponse | null> {
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `${OWM_BASE}/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return null;
    const json = (await res.json()) as OWMAirPollutionResponse;
    return Array.isArray(json.list) && json.list.length > 0 ? json : null;
  } catch {
    return null;
  }
}

// ── 4-Day Hourly Forecast Air Pollution ──────────────────────────────────────
export async function fetchOpenWeatherForecast(
  lat: number,
  lon: number,
  apiKey = getOpenWeatherApiKey()
): Promise<OWMAirPollutionResponse | null> {
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `${OWM_BASE}/data/2.5/air_pollution/forecast?lat=${lat}&lon=${lon}&appid=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return null;
    const json = (await res.json()) as OWMAirPollutionResponse;
    return Array.isArray(json.list) && json.list.length > 0 ? json : null;
  } catch {
    return null;
  }
}

// ── Historical Air Pollution (since 27 Nov 2020) ─────────────────────────────
export async function fetchOpenWeatherHistory(
  lat: number,
  lon: number,
  startUnix: number,
  endUnix: number,
  apiKey = getOpenWeatherApiKey()
): Promise<OWMAirPollutionResponse | null> {
  if (!apiKey) return null;
  const clampedStart = Math.max(OWM_MIN_HISTORY_UNIX, Math.floor(startUnix));
  const clampedEnd = Math.max(clampedStart + 3600, Math.floor(endUnix));
  try {
    const res = await fetch(
      `${OWM_BASE}/data/2.5/air_pollution/history?lat=${lat}&lon=${lon}&start=${clampedStart}&end=${clampedEnd}&appid=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return null;
    const json = (await res.json()) as OWMAirPollutionResponse;
    return Array.isArray(json.list) && json.list.length > 0 ? json : null;
  } catch {
    return null;
  }
}

// ── Current Weather (Temp, Humidity, Pressure, Wind) ─────────────────────────
export async function fetchOpenWeatherWeather(
  lat: number,
  lon: number,
  apiKey = getOpenWeatherApiKey()
): Promise<{ temperature: number | null; humidity: number | null; pressure: number | null; wind: number | null } | null> {
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `${OWM_BASE}/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return null;
    const json = await res.json();
    return {
      temperature: json.main?.temp !== undefined ? Math.round(json.main.temp * 10) / 10 : null,
      humidity: json.main?.humidity ?? null,
      pressure: json.main?.pressure ?? null,
      wind: json.wind?.speed !== undefined ? Math.round(json.wind.speed * 10) / 10 : null,
    };
  } catch {
    return null;
  }
}

// ── Geocoding API ────────────────────────────────────────────────────────────
export async function geocodeCityOpenWeather(
  query: string,
  apiKey = getOpenWeatherApiKey()
): Promise<Array<{ name: string; state?: string; country?: string; lat: number; lon: number }>> {
  if (!apiKey || !query.trim()) return [];
  try {
    const res = await fetch(
      `${OWM_BASE}/geo/1.0/direct?q=${encodeURIComponent(query.trim())}&limit=5&appid=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function reverseGeocodeOpenWeather(
  lat: number,
  lon: number,
  apiKey = getOpenWeatherApiKey()
): Promise<{ city: string; displayCity: string } | null> {
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `${OWM_BASE}/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      const place = data[0];
      const city = place.name || 'Unknown Location';
      const extra = [place.state, place.country].filter(Boolean).join(', ');
      return {
        city,
        displayCity: extra ? `${city}, ${extra}` : city,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validate an OpenWeather API key against the Air Pollution endpoint
 */
export async function validateOpenWeatherKey(apiKey: string): Promise<{ valid: boolean; error?: string }> {
  const cleaned = apiKey.trim();
  if (!cleaned) return { valid: false, error: 'API key is empty.' };
  try {
    const res = await fetch(
      `${OWM_BASE}/data/2.5/air_pollution?lat=12.2958&lon=76.6450&appid=${encodeURIComponent(cleaned)}`
    );
    if (res.ok) return { valid: true };
    const body = await res.json().catch(() => ({}));
    return {
      valid: false,
      error: body?.message || `HTTP ${res.status}`,
    };
  } catch {
    return { valid: false, error: 'Network error reaching api.openweathermap.org' };
  }
}
