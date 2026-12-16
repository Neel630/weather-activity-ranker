import type {
  Clock,
  ForecastProvider,
  Geocoder,
  MarineProvider,
} from "../../src/ports/index.js";
import type {
  Coordinates,
  GeoPlace,
  MarineForecast,
} from "../../src/types/index.js";
import { localDate, windowDates } from "../../src/utils/dates.js";
import { forecastDay, place } from "./builders.js";

/** In-memory stand-in for Open-Meteo. */
export class FakeUpstream
  implements Geocoder, ForecastProvider, MarineProvider
{
  calls = { geocode: 0, forecast: 0, marine: 0 };
  failGeocode = false;
  failForecast = false;
  failMarine = false;
  coastal = true;

  constructor(
    private readonly clock: Clock,
    private readonly latencyMs = 0,
  ) {}

  private wait() {
    return this.latencyMs
      ? new Promise((r) => setTimeout(r, this.latencyMs))
      : Promise.resolve();
  }
  private dates(where: Coordinates, days: number) {
    return windowDates(localDate(this.clock.now(), where.timezone), days);
  }

  async geocode(name: string, countryCode?: string): Promise<GeoPlace | null> {
    this.calls.geocode++;
    await this.wait();
    if (this.failGeocode) throw new Error("ECONNRESET");
    if (name.toLowerCase() === "nowhere") return null;
    return place({ name, countryCode: countryCode ?? "CC" });
  }

  async fetchForecast(where: Coordinates, days: number) {
    this.calls.forecast++;
    await this.wait();
    if (this.failForecast) throw new Error("upstream down");
    return this.dates(where, days).map((date) => forecastDay({ date }));
  }

  async fetchMarine(where: Coordinates, days: number): Promise<MarineForecast> {
    this.calls.marine++;
    await this.wait();
    if (this.failMarine) throw new Error("marine down");
    if (!this.coastal) return { available: false, reason: "inland", rows: [] };
    return {
      available: true,
      rows: this.dates(where, days).map((date) => ({
        date,
        waveHeightMax: 1.4,
        wavePeriodMax: 9,
        swellHeightMax: 1.2,
        swellPeriodMax: 11,
      })),
    };
  }
}
