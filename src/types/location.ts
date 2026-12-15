/** Where a place is. Enough to ask Open-Meteo for its weather. */
export interface Coordinates {
  latitude: number;
  longitude: number;
  timezone: string; // IANA, e.g. "Europe/Lisbon"
}

/** A place as returned by the geocoder. */
export interface GeoPlace extends Coordinates {
  id: number;
  name: string;
  admin1: string | null;
  country: string | null;
  countryCode: string | null;
  elevation: number | null;
}

/** A place we've stored. `lastRequestedAt` (epoch ms) drives which places the background job keeps warm. */
export interface Location extends GeoPlace {
  lastRequestedAt: number;
}

/** What a caller asks for: free text plus an optional ISO 3166-1 alpha-2 hint. */
export interface LocationQuery {
  city: string;
  countryCode?: string;
}
