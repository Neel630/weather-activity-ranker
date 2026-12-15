import { assessRefresh } from "../domain/freshness/refreshPolicy.js";
import type { Clock, SyncStateRepository } from "../ports/index.js";
import type { Location, Source, SyncPolicyConfig } from "../types/index.js";
import { SingleFlight } from "../utils/singleFlight.js";
import type { WeatherSource } from "./sources/weatherSource.js";

export interface WeatherSync {
  /** Brings every source up to date for the window. Returns the sources whose refresh FAILED (never throws for upstream errors). */
  ensureFresh(location: Location, dates: string[]): Promise<Source[]>;
}

/**
 * Coordinates the sources: asks the pure freshness policy what to do, refreshes (once per source+location even
 * under concurrency), and records the outcome. Knows nothing about Open-Meteo, SQL or scoring.
 */
export class WeatherSyncService implements WeatherSync {
  constructor(
    private readonly sources: readonly WeatherSource[],
    private readonly syncStates: SyncStateRepository,
    private readonly clock: Clock,
    private readonly policy: SyncPolicyConfig,
    private readonly flights = new SingleFlight(),
  ) {}

  async ensureFresh(location: Location, dates: string[]): Promise<Source[]> {
    const outcomes = await Promise.all(
      this.sources.map((s) => this.ensureSource(s, location, dates)),
    );
    return this.sources.filter((_, i) => !outcomes[i]).map((s) => s.name);
  }

  /** Check + refresh as one single-flight unit, so a late arrival re-checks rather than double-fetching. */
  private ensureSource(
    source: WeatherSource,
    location: Location,
    dates: string[],
  ): Promise<boolean> {
    return this.flights.run(`${source.name}:${location.id}`, async () => {
      if (!(await this.needsRefresh(source, location, dates))) return true;
      try {
        const { hasData, fetchedAt } = await source.refresh(location);
        await this.syncStates.recordSuccess(
          location.id,
          source.name,
          fetchedAt,
          hasData,
        );
        return true;
      } catch (error) {
        const message = String((error as Error)?.message ?? error).slice(
          0,
          500,
        );
        await this.syncStates.recordFailure(
          location.id,
          source.name,
          this.clock.now(),
          message,
        );
        return false;
      }
    });
  }

  private async needsRefresh(
    source: WeatherSource,
    location: Location,
    dates: string[],
  ): Promise<boolean> {
    const verdict = assessRefresh({
      now: this.clock.now(),
      state: await this.syncStates.get(location.id, source.name),
      ttlMs: source.ttlMs,
      emptyRecheckMs: source.emptyRecheckMs,
      retryCooldownMs: this.policy.retryCooldownMs,
      minRefreshIntervalMs: this.policy.minRefreshIntervalMs,
    });
    if (verdict !== "CHECK_COVERAGE") return verdict === "REFRESH";
    // Fresh by age, but the window may have moved (e.g. local midnight passed) past what we hold.
    return (
      (await source.coverage(location, dates[0]!, dates.at(-1)!)) < dates.length
    );
  }
}
