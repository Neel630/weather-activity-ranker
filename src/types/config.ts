export interface Config {
  port: number;
  /** `sqlite:./data/weather.db` (default) or `sqlite::memory:`. See infrastructure/storeFactory.ts. */
  databaseUrl: string;
  days: number;
  maxMarineDistanceKm: number;
  requestTimeoutMs: number;
}
