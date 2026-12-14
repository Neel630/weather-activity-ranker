import type {
  Coordinates,
  ForecastDay,
  MarineDay,
  MarineForecast,
} from "../../types/index.js";
import { haversineKm } from "../../utils/geo.js";
import type { ForecastResponse, MarineResponse, Series } from "./apiTypes.js";

const nz = (v: number | null | undefined): number | null =>
  v === undefined || v === null || Number.isNaN(v) ? null : v;

/** Highest value per local date from an hourly series (times look like "2026-12-12T14:00"). */
function maxByDate(
  times: string[] = [],
  values: Series = [],
): Map<string, number> {
  const out = new Map<string, number>();
  times.forEach((t, i) => {
    const v = values[i];
    if (v === null || v === undefined) return;
    const date = t.slice(0, 10);
    out.set(date, Math.max(out.get(date) ?? -Infinity, v));
  });
  return out;
}

export function normalizeForecast(json: ForecastResponse): ForecastDay[] {
  const d = json?.daily;
  if (!d?.time?.length)
    throw new Error("Malformed forecast response: no daily data");
  const depth = maxByDate(json.hourly?.time, json.hourly?.snow_depth); // metres
  return d.time.map((date, i) => ({
    date,
    weatherCode: nz(d.weather_code?.[i]),
    tempMax: nz(d.temperature_2m_max?.[i]),
    tempMin: nz(d.temperature_2m_min?.[i]),
    precipSum: nz(d.precipitation_sum?.[i]),
    precipProbMax: nz(d.precipitation_probability_max?.[i]),
    snowfallSum: nz(d.snowfall_sum?.[i]),
    snowDepthMax: depth.get(date) ?? null,
    windMax: nz(d.wind_speed_10m_max?.[i]),
    gustMax: nz(d.wind_gusts_10m_max?.[i]),
    sunshineS: nz(d.sunshine_duration?.[i]),
    daylightS: nz(d.daylight_duration?.[i]),
  }));
}

/**
 * The marine API answers for the nearest *ocean* grid cell, which for an inland city can be hundreds of km
 * away. So it only counts as "available" if the cell Open-Meteo used is close to the place.
 */
export function normalizeMarine(
  json: MarineResponse,
  where: Coordinates,
  maxDistanceKm: number,
): MarineForecast {
  const d = json?.daily;
  if (!d?.time?.length)
    return { available: false, reason: "empty marine response", rows: [] };
  const rows: MarineDay[] = d.time.map((date, i) => ({
    date,
    waveHeightMax: nz(d.wave_height_max?.[i]),
    wavePeriodMax: nz(d.wave_period_max?.[i]),
    swellHeightMax: nz(d.swell_wave_height_max?.[i]),
    swellPeriodMax: nz(d.swell_wave_period_max?.[i]),
  }));
  if (!rows.some((r) => (r.swellHeightMax ?? r.waveHeightMax) !== null)) {
    return {
      available: false,
      reason: "no wave data (inland or unsupported)",
      rows: [],
    };
  }
  const cellLat = nz(json.latitude);
  const cellLon = nz(json.longitude);
  if (cellLat !== null && cellLon !== null) {
    const km = haversineKm(where.latitude, where.longitude, cellLat, cellLon);
    if (km > maxDistanceKm)
      return {
        available: false,
        reason: `nearest ocean cell is ${Math.round(km)} km away`,
        rows: [],
      };
  }
  return { available: true, rows };
}
