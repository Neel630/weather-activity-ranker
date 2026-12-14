// To Save data
// Persistence ports, one per aggregate (Interface Segregation): a component that only reads forecasts
// can't accidentally depend on location or sync-state storage. Adapters implement them; contract tests pin them.
//
// Keep adapters swappable (SQLite <-> Postgres <-> etc.) by only exposing portable values across this boundary:
//  - every method is async (better-sqlite3 is sync, `pg` is not);

import type {
  ForecastDay,
  GeoPlace,
  Location,
  MarineDay,
  Source,
  StoredForecastDay,
  StoredMarineDay,
  SyncState,
} from "../types/index.js";

export interface LocationRepository {
  findByQueryKey(queryKey: string): Promise<Location | null>;
  findById(id: number): Promise<Location | null>;
  /** Upsert the place and remember that `queryKey` resolves to it. */
  save(place: GeoPlace, queryKey: string, now: number): Promise<void>;
  touch(id: number, now: number): Promise<void>;
  /** Places requested at or after `since`, most recent first. */
  findRequestedSince(since: number): Promise<Location[]>;
}

export interface ForecastRepository {
  /** Upsert rows, and drop this location's rows dated before `today`. */
  saveWindow(
    locationId: number,
    rows: ForecastDay[],
    fetchedAt: number,
    today: string,
  ): Promise<void>;
  /** Inclusive date range, ascending. */
  findRange(
    locationId: number,
    from: string,
    to: string,
  ): Promise<StoredForecastDay[]>;
}

export interface MarineRepository {
  /** Same as forecasts, but an empty `rows` clears all marine data for the location. */
  saveWindow(
    locationId: number,
    rows: MarineDay[],
    fetchedAt: number,
    today: string,
  ): Promise<void>;
  findRange(
    locationId: number,
    from: string,
    to: string,
  ): Promise<StoredMarineDay[]>;
}

export interface SyncStateRepository {
  get(locationId: number, source: Source): Promise<SyncState | null>;
  /** Sets attempt + success, clears the error. */
  recordSuccess(
    locationId: number,
    source: Source,
    at: number,
    hasData: boolean,
  ): Promise<void>;
  /** Sets attempt + error; must NOT touch the last success or hasData. */
  recordFailure(
    locationId: number,
    source: Source,
    at: number,
    error: string,
  ): Promise<void>;
}

/** The persistence adapter as a whole: what a database implementation provides. */
export interface WeatherStore {
  readonly locations: LocationRepository;
  readonly forecasts: ForecastRepository;
  readonly marine: MarineRepository;
  readonly syncStates: SyncStateRepository;
  close(): Promise<void>;
}
