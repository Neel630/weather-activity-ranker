import type {
  ForecastProvider,
  Geocoder,
  MarineProvider,
} from "../../ports/index.js";
import type {
  Coordinates,
  ForecastDay,
  GeoPlace,
  MarineForecast,
} from "../../types/index.js";
import type {
  ForecastResponse,
  GeocodeResponse,
  MarineResponse,
} from "./apiTypes.js";
import {
  HttpError,
  JsonHttpClient,
  type HttpOptions,
} from "./jsonHttpClient.js";
import { normalizeForecast, normalizeMarine } from "./normalizers.js";

const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const MARINE_URL = "https://marine-api.open-meteo.com/v1/marine";

const FORECAST_DAILY = [
  "weather_code",
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_sum",
  "precipitation_probability_max",
  "snowfall_sum",
  "wind_speed_10m_max",
  "wind_gusts_10m_max",
  "sunshine_duration",
  "daylight_duration",
].join(",");
const MARINE_DAILY = [
  "wave_height_max",
  "wave_period_max",
  "swell_wave_height_max",
  "swell_wave_period_max",
].join(",");

export class OpenMeteoGeocoder implements Geocoder {
  constructor(private readonly http: JsonHttpClient) {}

  async geocode(name: string, countryCode?: string): Promise<GeoPlace | null> {
    const json = await this.http.get<GeocodeResponse>(GEOCODE_URL, {
      name,
      count: 1,
      language: "en",
      format: "json",
      ...(countryCode ? { countryCode } : {}),
    });
    const r = json?.results?.[0];
    if (!r) return null;
    return {
      id: r.id,
      name: r.name,
      admin1: r.admin1 ?? null,
      country: r.country ?? null,
      countryCode: r.country_code ?? null,
      latitude: r.latitude,
      longitude: r.longitude,
      elevation: r.elevation ?? null,
      timezone: r.timezone ?? "UTC",
    };
  }
}

export class OpenMeteoForecastProvider implements ForecastProvider {
  constructor(private readonly http: JsonHttpClient) {}

  async fetchForecast(
    where: Coordinates,
    days: number,
  ): Promise<ForecastDay[]> {
    const json = await this.http.get<ForecastResponse>(FORECAST_URL, {
      latitude: where.latitude,
      longitude: where.longitude,
      timezone: where.timezone,
      forecast_days: days,
      daily: FORECAST_DAILY,
      hourly: "snow_depth",
      temperature_unit: "celsius",
      wind_speed_unit: "kmh",
      precipitation_unit: "mm",
    });
    return normalizeForecast(json);
  }
}

export class OpenMeteoMarineProvider implements MarineProvider {
  constructor(
    private readonly http: JsonHttpClient,
    private readonly maxDistanceKm: number,
  ) {}

  async fetchMarine(where: Coordinates, days: number): Promise<MarineForecast> {
    try {
      const json = await this.http.get<MarineResponse>(MARINE_URL, {
        latitude: where.latitude,
        longitude: where.longitude,
        timezone: where.timezone,
        forecast_days: days,
        daily: MARINE_DAILY,
      });
      return normalizeMarine(json, where, this.maxDistanceKm);
    } catch (e) {
      // Assumption (unverified live): points with no ocean nearby answer HTTP 400.
      if (e instanceof HttpError && e.status === 400)
        return { available: false, reason: e.message, rows: [] };
      throw e;
    }
  }
}

export interface OpenMeteoOptions extends HttpOptions {
  maxMarineDistanceKm?: number;
}

/** Factory: one shared HTTP client, one adapter per port. */
export function createOpenMeteoProviders({
  maxMarineDistanceKm = 30,
  ...http
}: OpenMeteoOptions = {}) {
  const client = new JsonHttpClient(http);
  return {
    geocoder: new OpenMeteoGeocoder(client),
    forecast: new OpenMeteoForecastProvider(client),
    marine: new OpenMeteoMarineProvider(client, maxMarineDistanceKm),
  };
}
