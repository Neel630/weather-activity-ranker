import type {
  MarineStatus,
  Source,
  StoredForecastDay,
  StoredMarineDay,
  SyncState,
} from "../../types/index.js";

export interface WindowStatusInput {
  now: number;
  forecastRows: StoredForecastDay[];
  marineRows: StoredMarineDay[];
  marineSync: SyncState | null;
  /** Sources whose refresh failed during this request. */
  failed: Source[];
  forecastTtlMs: number;
  marineTtlMs: number;
}

export interface WindowStatus {
  marineStatus: MarineStatus;
  dataAsOf: number;
  stale: boolean;
}

/** How trustworthy is the window we're about to serve? Pure, so every branch is unit-testable. */
export function assessWindow(i: WindowStatusInput): WindowStatus {
  const marineStatus: MarineStatus = i.marineRows.length
    ? "AVAILABLE"
    : i.marineSync?.lastSuccessAt != null && !i.marineSync.hasData
      ? "NOT_COASTAL"
      : "UNAVAILABLE";

  const oldestForecast = Math.min(...i.forecastRows.map((r) => r.fetchedAt));
  const oldestMarine = i.marineRows.length
    ? Math.min(...i.marineRows.map((r) => r.fetchedAt))
    : Infinity;

  const stale =
    i.failed.length > 0 ||
    i.now - oldestForecast > i.forecastTtlMs ||
    (marineStatus === "AVAILABLE" && i.now - oldestMarine > i.marineTtlMs) ||
    marineStatus === "UNAVAILABLE";

  return {
    marineStatus,
    dataAsOf:
      marineStatus === "AVAILABLE"
        ? Math.min(oldestForecast, oldestMarine)
        : oldestForecast,
    stale,
  };
}
