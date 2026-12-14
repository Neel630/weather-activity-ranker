export interface Config {
  port: number;
  /** `sqlite:./data/weather.db` (default) or `sqlite::memory:`. See infrastructure/storeFactory.ts. */
  databaseUrl: string;
  days: number;
  forecastTtlMs: number;
  marineTtlMs: number;
  noMarineRecheckMs: number;
  retryCooldownMs: number;
  minRefreshIntervalMs: number;
  backgroundRefreshMs: number;
  hotLocationWindowMs: number;
  backgroundSpacingMs: number;
  maxMarineDistanceKm: number;
  requestTimeoutMs: number;
}

// Interface Segregation for config: each component declares the few settings it actually reads.
export type SyncPolicyConfig = Pick<
  Config,
  "retryCooldownMs" | "minRefreshIntervalMs"
>;
export type WindowConfig = Pick<
  Config,
  "days" | "forecastTtlMs" | "marineTtlMs"
>;
export type HotRefreshConfig = Pick<
  Config,
  "days" | "hotLocationWindowMs" | "backgroundSpacingMs"
>;
