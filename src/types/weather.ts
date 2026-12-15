/** One local calendar day of forecast facts. Any value can be null: the API doesn't always have it. */
export interface ForecastDay {
  date: string; // YYYY-MM-DD in the location's timezone
  weatherCode: number | null; // WMO code
  tempMax: number | null; // degC
  tempMin: number | null;
  precipSum: number | null; // mm
  precipProbMax: number | null; // %
  snowfallSum: number | null; // cm
  snowDepthMax: number | null; // m
  windMax: number | null; // km/h
  gustMax: number | null; // km/h
  sunshineS: number | null; // seconds
  daylightS: number | null; // seconds
}

export interface MarineDay {
  date: string;
  waveHeightMax: number | null; // m, all waves
  wavePeriodMax: number | null; // s
  swellHeightMax: number | null; // m, swell only
  swellPeriodMax: number | null; // s
}

/** Rows as persisted: the facts plus when we fetched them (epoch ms). */
export interface StoredForecastDay extends ForecastDay {
  fetchedAt: number;
}
export interface StoredMarineDay extends MarineDay {
  fetchedAt: number;
}

/**
 * AVAILABLE   - we hold wave data.
 * NOT_COASTAL - we asked and there is none (inland).
 * UNAVAILABLE - we couldn't find out (upstream failing, nothing cached).
 */
export type MarineStatus = "AVAILABLE" | "NOT_COASTAL" | "UNAVAILABLE";

/** What a marine provider returns: rows, or an explicit "no ocean data here". */
export type MarineForecast =
  | { available: true; rows: MarineDay[] }
  | { available: false; reason: string; rows: [] };
