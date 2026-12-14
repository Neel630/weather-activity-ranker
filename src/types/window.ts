import type { Location } from './location.js';
import type { MarineStatus } from './weather.js';
import type { StoredForecastDay, StoredMarineDay } from './weather.js';

export interface WindowDay {
  date: string;
  forecast: StoredForecastDay;
  marine: StoredMarineDay | null;
}

/** The stored 7-day picture for one place, plus how trustworthy it is. */
export interface WeatherWindow {
  location: Location;
  days: WindowDay[];
  marineStatus: MarineStatus;
  /** Epoch ms of the oldest fetch behind this answer. */
  dataAsOf: number;
  stale: boolean;
}
