// Real API Integration Service for Live Air Quality Data
// Primary: OpenWeather Air Pollution API (with Open-Meteo + WAQI fallback)

import { fetchAQIByCoords } from './LocationService';

export interface RealAPIResponse {
  status: string;
  data: {
    aqi: number;
    owmIndex?: 1 | 2 | 3 | 4 | 5;
    owmLabel?: string;
    time: {
      s: string;
      tz: string;
      v: number;
    };
    iaqi: {
      pm25?: { v: number };
      pm10?: { v: number };
      no2?: { v: number };
      so2?: { v: number };
      co?: { v: number };
      o3?: { v: number };
      no?: { v: number };
      nh3?: { v: number };
    };
    city: {
      name: string;
      geo: [number, number];
    };
    hourlyForecast?: Array<{ dt: number; aqi: number; owmIndex: number; pm25: number; pm10: number }>;
    source?: string;
  };
}

export class RealTimeAPIService {
  private apiKey: string;
  private baseUrl = 'https://api.waqi.info';

  constructor(apiKey?: string) {
    this.apiKey = import.meta.env.VITE_AQICN_API_TOKEN || apiKey || 'bd45be6b79cfe3e4d6ebafa0f1c815a31131fa1d';
  }

  /**
   * Fetch real-time air quality data for coordinates via OpenWeather -> Open-Meteo -> WAQI
   */
  async fetchRealTimeData(lat: number, lng: number, stationLabel = 'Station'): Promise<RealAPIResponse | null> {
    try {
      const station = await fetchAQIByCoords(lat, lng, stationLabel);
      if (station) {
        return {
          status: 'ok',
          data: {
            aqi: station.aqi,
            owmIndex: station.owmIndex,
            owmLabel: station.owmLabel,
            time: {
              s: station.time,
              tz: 'UTC',
              v: Math.floor(Date.now() / 1000),
            },
            iaqi: {
              pm25: station.pm25 !== null ? { v: station.pm25 } : undefined,
              pm10: station.pm10 !== null ? { v: station.pm10 } : undefined,
              no2: station.no2 !== null ? { v: station.no2 } : undefined,
              so2: station.so2 !== null ? { v: station.so2 } : undefined,
              co: station.co !== null ? { v: station.co } : undefined,
              o3: station.o3 !== null ? { v: station.o3 } : undefined,
              no: station.no !== null ? { v: station.no } : undefined,
              nh3: station.nh3 !== null ? { v: station.nh3 } : undefined,
            },
            city: {
              name: station.stationName,
              geo: [lat, lng],
            },
            hourlyForecast: station.hourlyForecast,
            source: station.source,
          },
        };
      }
    } catch {
      // Fallback to WAQI direct feed
    }

    // Fallback to WAQI
    try {
      const response = await fetch(`${this.baseUrl}/feed/geo:${lat};${lng}/?token=${this.apiKey}`);
      if (!response.ok) return null;
      const data = await response.json();
      if (data.status !== 'ok') return null;
      return data;
    } catch {
      return null;
    }
  }

  async fetchMultipleStations(stations: Array<{ name: string; lat: number; lng: number }>) {
    return Promise.all(
      stations.map(async (station) => ({
        stationName: station.name,
        ...station,
        apiData: await this.fetchRealTimeData(station.lat, station.lng, station.name),
      }))
    );
  }

  convertToInternalFormat(apiResponse: RealAPIResponse, stationName: string) {
    const data = apiResponse.data;
    return {
      stationName,
      currentAQI: data.aqi || 0,
      owmIndex: data.owmIndex,
      owmLabel: data.owmLabel,
      pm25: data.iaqi.pm25?.v || 0,
      pm10: data.iaqi.pm10?.v || 0,
      no2: data.iaqi.no2?.v || 0,
      so2: data.iaqi.so2?.v || 0,
      co: data.iaqi.co?.v || 0,
      o3: data.iaqi.o3?.v || 0,
      no: data.iaqi.no?.v || 0,
      nh3: data.iaqi.nh3?.v || 0,
      timestamp: new Date(data.time.v * 1000),
      lat: data.city.geo[0],
      lng: data.city.geo[1],
      hourlyForecast: data.hourlyForecast || [],
      source: data.source || 'OPENWEATHER_API',
    };
  }

  async getAPIStatus() {
    try {
      const response = await fetch(`${this.baseUrl}/feed/beijing/?token=${this.apiKey}`);
      const data = await response.json();
      return {
        isWorking: data.status === 'ok',
        apiKey: this.apiKey,
        rateLimit: response.headers.get('X-RateLimit-Remaining') || 'unknown',
        status: data.status,
      };
    } catch (error) {
      return {
        isWorking: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

export const realTimeAPI = new RealTimeAPIService();
