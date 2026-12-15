# weather-activity-ranker

Node.js + TypeScript + GraphQL (Yoga) backend that takes a city or town and ranks how good the **next 7 days** are for
**skiing, surfing, outdoor sightseeing and indoor sightseeing**, using [Open-Meteo](https://open-meteo.com) data that is
**persisted** (SQLite, behind ports so Postgres is a drop-in) and refreshed lazily and in the background rather than fetched per request.

How I got here (open questions, assumptions, what I cut): **[WORKLOG.md](WORKLOG.md)**.

## Run it

```bash
npm install            # Node >= 20 (.nvmrc says 22)
npm test               # 65 tests, no network needed (Open-Meteo is faked)
npm run dev            # http://localhost:4000/graphql (GraphiQL in the browser), restarts on change
```

```graphql
query {
  activityRankings(city: "Spiti", countryCode: "IN") {
    location {
      name
      region
      country
      timezone
    }
    dataAsOf
    stale
    rankings {
      # activities, best first
      rank
      activity
      weeklyScore
      bestDay
      days {
        date
        score
        rank
        reasons
      } # chronological; rank 1 = best day for this activity
    }
    weather {
      date
      tempMaxC
      snowDepthM
      swellHeightM
      precipitationMm
    }
  }
}
```

Env: `PORT`, `DATABASE_URL` (default `sqlite:./data/weather.db`), `FORECAST_TTL_MIN` (180), `MARINE_TTL_MIN` (360),
`BACKGROUND_REFRESH_MIN` (60, `0` disables), `MAX_MARINE_DISTANCE_KM` (30).

## Architecture

Dependencies point **inward**: `graphql / infrastructure -> application -> domain -> types`. Enforced by `test/architecture.test.ts`.

```
src/
  types/            Data shapes only, one file per concern: location, weather, sync, window, scoring, ranking, config
  ports/            Interfaces the app depends on: clock, repositories (4, segregated), providers (3, segregated)
  errors/           AppError + typed subclasses with stable codes
  config/ utils/    loadConfig; SingleFlight, dates, helpers
  domain/           Pure, no I/O
    location/         query parsing + validation + cache key
    freshness/        refreshPolicy (when to refetch), windowStatus
    scoring/          curves, factors, activities/{skiing,surfing,outdoor,indoor}, rankWeek
  application/      Use cases and services, depend on ports only
    sources/          WeatherSource strategy: forecastSource, marineSource
  infrastructure/   Adapters
    sqlite/           one repository class per port + shared connection + schema
    openMeteo/        JsonHttpClient (timeout/retry), normalizers, one provider per port
  graphql/          typeDefs, context, resolvers (thin), presenters, errors   (validation/parsing is in domain/location)
  compositionRoot.ts   wires concrete classes together        
  server.ts   process entry point
```

## How it works

```
GraphQL resolver: parseLocationQuery -> RankActivities.execute
  -> WeatherWindowService.getWindow
       1. CachedLocationResolver: typed text -> stored place (geocoder only on a miss)
       2. WeatherSyncService.ensureFresh: per source, assessRefresh() -> refresh via WeatherSource -> record outcome
       3. read the 7-day window from the repositories; assessWindow() -> marine status, dataAsOf, stale
  -> rankWeek(days, scorers)
```

**Data model**: `locations`, `geocode_cache`, `forecast_daily`, `marine_daily` (one row per place per _local_ date) and `sync_state`
(last attempt / success / error per place + source, plus "no ocean data here"). We store weather _facts_, not scores, so retuning
scoring never needs a refetch. Rows are upserted in place; no forecast history.

**Refresh**: a source is refreshed when never fetched, older than its TTL (forecast 3h, marine 6h), or the 7-day window moved
(e.g. local midnight) and is no longer fully covered. Concurrent requests share one upstream call; on upstream failure we **serve stale
data** with `stale: true` and back off 60s (nothing cached -> `WEATHER_UNAVAILABLE`); HTTP calls time out and retry with backoff on 5xx/429/network errors only.

**Scoring**: per activity, a few 0-1 factors (piecewise-linear curves); day score = 100 x product of weighted factors, so no snow / no
waves can't be rescued by nice temperatures. Each day returns its top `reasons`. Weekly score = mean of daily scores.

| Activity            | Driven by                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| Skiing              | snow depth (gate), temperature, gusts (lifts), bonus for fresh snow                                    |
| Surfing             | swell height + period, wind speed, thunderstorms; 0 if no ocean within 30 km                           |
| Outdoor sightseeing | temperature comfort, rain amount + probability, snow, gusts, sunshine, thunderstorms                   |
| Indoor sightseeing  | baseline 40, rising to 100 as outdoor conditions worsen, reduced when weather makes travel itself hard |
