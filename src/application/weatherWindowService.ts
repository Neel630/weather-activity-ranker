import { assessWindow } from "../domain/freshness/windowStatus.js";
import { WeatherUnavailableError } from "../errors/index.js";
import type {
  Clock,
  ForecastRepository,
  MarineRepository,
  SyncStateRepository,
} from "../ports/index.js";
import type {
  LocationQuery,
  WeatherWindow,
  WindowConfig,
} from "../types/index.js";
import { localDate, windowDates } from "../utils/dates.js";
import type { LocationResolver } from "./locationResolver.js";
import type { WeatherSync } from "./weatherSyncService.js";

export interface WeatherWindowProvider {
  getWindow(query: LocationQuery): Promise<WeatherWindow>;
}

export interface WeatherWindowDeps {
  resolver: LocationResolver;
  sync: WeatherSync;
  forecasts: ForecastRepository;
  marine: MarineRepository;
  syncStates: SyncStateRepository;
  clock: Clock;
  config: WindowConfig;
}

/** "What do we know about this place for the next N days, and how much should you trust it?" Always read from the store. */
export class WeatherWindowService implements WeatherWindowProvider {
  constructor(private readonly deps: WeatherWindowDeps) {}

  async getWindow(query: LocationQuery): Promise<WeatherWindow> {
    const { resolver, sync, forecasts, marine, syncStates, clock, config } =
      this.deps;

    const location = await resolver.resolve(query);
    const dates = windowDates(
      localDate(clock.now(), location.timezone),
      config.days,
    );
    const [from, to] = [dates[0]!, dates.at(-1)!];
    const failed = await sync.ensureFresh(location, dates);

    const forecastRows = await forecasts.findRange(location.id, from, to);
    if (!forecastRows.length) {
      throw new WeatherUnavailableError(
        "Weather data is temporarily unavailable for this location",
      );
    }
    const [marineRows, marineSync] = await Promise.all([
      marine.findRange(location.id, from, to),
      syncStates.get(location.id, "marine"),
    ]);

    const { marineStatus, dataAsOf, stale } = assessWindow({
      now: clock.now(),
      forecastRows,
      marineRows,
      marineSync,
      failed,
      forecastTtlMs: config.forecastTtlMs,
      marineTtlMs: config.marineTtlMs,
    });
    const marineByDate = new Map(marineRows.map((r) => [r.date, r]));
    return {
      location,
      days: forecastRows.map((forecast) => ({
        date: forecast.date,
        forecast,
        marine: marineByDate.get(forecast.date) ?? null,
      })),
      marineStatus,
      dataAsOf,
      stale,
    };
  }
}
