# Working log

Written as I went: open questions, the assumption I committed to, decisions and what I cut.
Where I'd normally ask a PM, the question comes first and the assumption I went with is in **bold**.

## 1. Reading the brief: questions and assumptions

| # | Question I'd ask | Assumption I went with |
|---|---|---|
| 1 | What does "rank" mean: rank days within an activity, or activities against each other? | **So I am thinking of going with Both.** Per-day scores with each day's rank within its activity, plus activities ordered by weekly score. Cheap to return both. |
| 2 | "City or town" is ambiguous ("Springfield"). | **Geocoder's top hit**, optional `countryCode`, echo the resolved place. 
| 3 | Skiing in a *city*: score the city or nearby resorts? | **The city's coordinates.** No resort dataset; honest about what the service knows. |
| 4 | Is indoor sightseeing absolute or relative to the outdoors? | **Relative.** Absolute would be ~100 every day and useless for ranking. 40 baseline, up to 100 as outdoors worsens, minus a travel-disruption penalty. |
| 5 | How fresh must it be? | It should be in **Hours, not minutes.** |
| 6 | What is "the next 7 days" / whose timezone? | **Today + 6 in the place's local timezone.** Stored dates are local dates. |

1. **Data sources.** Open-Meteo Forecast (daily + hourly `snow_depth`), Marine (waves) and Geocoding. There is no "surf" or "ski" product, so scoring is mine(derived after discussing with gpt)
2. **TypeScript + Yoga.** Strict TS; domain types shared by scoring, service, client and adapters. 
3. **Storage: SQLite, behind a repository port.** SQLite = can be swap with postgresql with some changes.
4. **Single-flight, check *inside* the flight.** Concurrent cold requests share one upstream call; a late arrival re-checks freshness rather than double-fetching.
5. **Scoring = product of weighted 0-1 factors.** Gate-style activities (skiing needs snow, surfing needs waves) shouldn't be rescued by pleasant temperatures; an average would allow that. Each day returns top reasons so a score is explainable.
6. **GraphQL shape.** One query returning rankings *and* the stored weather behind them, plus `dataAsOf` / `stale` so the client can judge data quality. Stable error codes (`LOCATION_NOT_FOUND`, `WEATHER_UNAVAILABLE`, `BAD_USER_INPUT`).

## 3. Cut / not done (and why)

- **Postgres adapter:** - sqlite is easy to use and get started. PG will require some efforts to swap.
- **`searchLocations` disambiguation, resort-aware skiing:** scope; next steps.
- **Batched upstream calls** (Open-Meteo takes many coordinates per request)
- **Forecast history / accuracy tracking:** upserts overwrite.
- **Auth, rate limiting, metrics, ESLint/Prettier:** out of scope for an exercise.
