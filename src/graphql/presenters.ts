// Domain -> GraphQL shape. Naming and units live here, so the domain stays free of API concerns.
import type {
  ActivityRankingsResult,
  Location,
  WindowDay,
} from "../types/index.js";

export const presentLocation = (l: Location) => ({
  id: l.id,
  name: l.name,
  region: l.admin1,
  country: l.country,
  countryCode: l.countryCode,
  latitude: l.latitude,
  longitude: l.longitude,
  elevationM: l.elevation,
  timezone: l.timezone,
});

const hours = (seconds: number | null) =>
  seconds === null ? null : Math.round(seconds / 360) / 10;

export const presentDayWeather = ({
  date,
  forecast: f,
  marine: m,
}: WindowDay) => ({
  date,
  weatherCode: f.weatherCode,
  tempMaxC: f.tempMax,
  tempMinC: f.tempMin,
  precipitationMm: f.precipSum,
  precipitationProbabilityPct: f.precipProbMax,
  snowfallCm: f.snowfallSum,
  snowDepthM: f.snowDepthMax,
  windMaxKmh: f.windMax,
  gustMaxKmh: f.gustMax,
  sunshineHours: hours(f.sunshineS),
  swellHeightM: m?.swellHeightMax ?? null,
  swellPeriodS: m?.swellPeriodMax ?? null,
  waveHeightM: m?.waveHeightMax ?? null,
});

export const presentRankings = (r: ActivityRankingsResult) => ({
  location: presentLocation(r.location),
  dataAsOf: new Date(r.dataAsOf).toISOString(),
  stale: r.stale,
  rankings: r.rankings,
  weather: r.days.map(presentDayWeather),
});
