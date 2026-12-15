// The ONE place that knows concrete classes and wires them together (Dependency Inversion: everything else
// depends on interfaces).
import { createYoga } from "graphql-yoga";
import {
  CachedLocationResolver,
  ForecastSource,
  MarineSource,
  RankActivities,
  WeatherSyncService,
  WeatherWindowService,
} from "./application/index.js";
import { schema } from "./graphql/schema.js";
import { systemClock } from "./infrastructure/clock/systemClock.js";
import type {
  Clock,
  ForecastProvider,
  Geocoder,
  MarineProvider,
  WeatherStore,
} from "./ports/index.js";
import type { Config } from "./types/index.js";
import type { GraphQLContext } from "./graphql/context.js";

export interface AppDependencies {
  config: Config;
  store: WeatherStore;
  geocoder: Geocoder;
  forecastProvider: ForecastProvider;
  marineProvider: MarineProvider;
  clock?: Clock;
}

export function createApp({
  config,
  store,
  geocoder,
  forecastProvider,
  marineProvider,
  clock = systemClock,
}: AppDependencies) {
  const resolver = new CachedLocationResolver(store.locations, geocoder, clock);

  // Adding a data feed = one more WeatherSource in this list.
  const sources = [
    new ForecastSource(forecastProvider, store.forecasts, clock, {
      days: config.days,
      ttlMs: config.forecastTtlMs,
    }),
    new MarineSource(marineProvider, store.marine, clock, {
      days: config.days,
      ttlMs: config.marineTtlMs,
      emptyRecheckMs: config.noMarineRecheckMs,
    }),
  ];
  const sync = new WeatherSyncService(sources, store.syncStates, clock, config);
  const windows = new WeatherWindowService({
    resolver,
    sync,
    forecasts: store.forecasts,
    marine: store.marine,
    syncStates: store.syncStates,
    clock,
    config,
  });
  const rankActivities = new RankActivities(windows);

  const yoga = createYoga<object, GraphQLContext>({
    schema,
    context: () => ({ rankActivities }),
    graphqlEndpoint: "/graphql",
    logging: false,
  });

  return { yoga, windows, rankActivities };
}
