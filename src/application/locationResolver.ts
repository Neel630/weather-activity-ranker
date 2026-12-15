import {
  locationQueryKey,
  normalizeCity,
} from "../domain/location/locationQuery.js";
import {
  LocationNotFoundError,
  WeatherUnavailableError,
} from "../errors/index.js";
import type { Clock, Geocoder, LocationRepository } from "../ports/index.js";
import type { Location, LocationQuery } from "../types/index.js";
import { SingleFlight } from "../utils/singleFlight.js";

export interface LocationResolver {
  resolve(query: LocationQuery): Promise<Location>;
}

/**
 * Resolves what the user typed to a stored place. Repository-backed cache in front of a Geocoder: the geocoder is
 * only called on a miss, and concurrent misses for the same text share one call.
 */
export class CachedLocationResolver implements LocationResolver {
  constructor(
    private readonly locations: LocationRepository,
    private readonly geocoder: Geocoder,
    private readonly clock: Clock,
    private readonly flights = new SingleFlight(),
  ) {}

  async resolve(query: LocationQuery): Promise<Location> {
    const key = locationQueryKey(query);
    const cached = await this.locations.findByQueryKey(key);
    if (cached) {
      await this.locations.touch(cached.id, this.clock.now());
      return cached;
    }

    let place;
    try {
      place = await this.flights.run(`geo:${key}`, () =>
        this.geocoder.geocode(normalizeCity(query.city), query.countryCode),
      );
    } catch {
      throw new WeatherUnavailableError(
        "Location lookup is temporarily unavailable",
      );
    }
    if (!place) throw new LocationNotFoundError(query);

    await this.locations.save(place, key, this.clock.now());
    return (await this.locations.findById(place.id))!;
  }
}
