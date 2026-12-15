import type { Location, Source } from "../../types/index.js";

/**
 * Strategy: one upstream feed we keep per location (forecast, marine, ...). 
 * If needed new source classes can be added easily and added to sources[] in the composition root
 */
export interface WeatherSource {
  readonly name: Source;
  /** How long a successful fetch stays fresh. */
  readonly ttlMs: number;
  /** When the last result was "no data for this place", how long before asking again. */
  readonly emptyRecheckMs: number;
  /** Fetch from the upstream and persist. Throws if the upstream fails. */
  refresh(location: Location): Promise<{ hasData: boolean; fetchedAt: number }>;
  /** How many of the dates in [from, to] we currently hold. */
  coverage(location: Location, from: string, to: string): Promise<number>;
}
