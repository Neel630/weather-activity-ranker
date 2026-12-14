import type { Config } from '../types/index.js';

const MIN = 60_000;
const DAY = 86_400_000;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const num = (v: string | undefined, d: number) => (v === undefined || v === '' ? d : Number(v));
  return {
    port: num(env.PORT, 4000),
    databaseUrl: env.DATABASE_URL ?? 'sqlite:./data/weather.db',
    days: 7,
    maxMarineDistanceKm: num(env.MAX_MARINE_DISTANCE_KM, 30),
    requestTimeoutMs: 8000,
  };
}
