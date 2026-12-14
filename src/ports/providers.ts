// To fetch data
// Upstream data ports, split by capability. Open-Meteo implements all three today, but a component
// that only needs geocoding can't see (or depend on) the weather endpoints, and each can be swapped alone.
import type { Coordinates, ForecastDay, GeoPlace, MarineForecast } from '../types/index.js';

export interface Geocoder {
  /** Best match for a place name, or null. */
  geocode(name: string, countryCode?: string): Promise<GeoPlace | null>;
}

export interface ForecastProvider {
  fetchForecast(where: Coordinates, days: number): Promise<ForecastDay[]>;
}

export interface MarineProvider {
  fetchMarine(where: Coordinates, days: number): Promise<MarineForecast>;
}
