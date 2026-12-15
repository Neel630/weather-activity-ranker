import type { Config } from "../types/index.js";

const MIN = 60_000;
const DAY = 86_400_000;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const num = (v: string | undefined, d: number) =>
    v === undefined || v === "" ? d : Number(v);
  return {
    port: num(env.PORT, 4000),
    databaseUrl: env.DATABASE_URL ?? "sqlite:./data/weather.db",
    days: 7,

    // Open-Meteo models update about hourly, but 7-day outlooks move slowly: 3h is plenty.
    forecastTtlMs: num(env.FORECAST_TTL_MIN, 180) * MIN,
    marineTtlMs: num(env.MARINE_TTL_MIN, 360) * MIN,
    // "No ocean here" is effectively permanent: re-check rarely.
    noMarineRecheckMs: 30 * DAY,
    // After a failed refresh serve what we have; don't hammer the upstream.
    retryCooldownMs: 60_000,
    // Floor between successful refreshes so the window-coverage check can't cause refetch loops.
    minRefreshIntervalMs: 5 * MIN,

    backgroundRefreshMs: num(env.BACKGROUND_REFRESH_MIN, 60) * MIN, // 0 disables
    hotLocationWindowMs: num(env.HOT_DAYS, 7) * DAY,
    backgroundSpacingMs: 250,

    maxMarineDistanceKm: num(env.MAX_MARINE_DISTANCE_KM, 30),
    requestTimeoutMs: 8000,
  };
}
