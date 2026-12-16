import { loadConfig } from "../../src/config/loadConfig.js";
import type {
  Config,
  ForecastDay,
  GeoPlace,
  MarineDay,
} from "../../src/types/index.js";

export const testConfig: Config = { ...loadConfig({}), backgroundSpacingMs: 0 };

export const place = (over: Partial<GeoPlace> = {}): GeoPlace => ({
  id: 42,
  name: "Lisbon",
  admin1: "Lisbon",
  country: "Portugal",
  countryCode: "PT",
  latitude: 38.7,
  longitude: -9.14,
  elevation: 10,
  timezone: "UTC",
  ...over,
});

export const forecastDay = (over: Partial<ForecastDay> = {}): ForecastDay => ({
  date: "2026-12-12",
  weatherCode: 1,
  tempMax: 21,
  tempMin: 12,
  precipSum: 0,
  precipProbMax: 5,
  snowfallSum: 0,
  snowDepthMax: 0,
  windMax: 10,
  gustMax: 20,
  sunshineS: 40000,
  daylightS: 43000,
  ...over,
});

export const marineDay = (over: Partial<MarineDay> = {}): MarineDay => ({
  date: "2026-12-12",
  waveHeightMax: 1.6,
  wavePeriodMax: 10,
  swellHeightMax: 1.5,
  swellPeriodMax: 12,
  ...over,
});

export const emptyForecastDay = (): ForecastDay => ({
  date: "2026-12-12",
  weatherCode: null,
  tempMax: null,
  tempMin: null,
  precipSum: null,
  precipProbMax: null,
  snowfallSum: null,
  snowDepthMax: null,
  windMax: null,
  gustMax: null,
  sunshineS: null,
  daylightS: null,
});
