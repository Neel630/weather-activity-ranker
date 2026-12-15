import type {
  Clock,
  ForecastProvider,
  ForecastRepository,
} from "../../ports/index.js";
import type { Location } from "../../types/index.js";
import { localDate } from "../../utils/dates.js";
import type { WeatherSource } from "./weatherSource.js";

export class ForecastSource implements WeatherSource {
  readonly name = "forecast" as const;
  readonly emptyRecheckMs = Number.POSITIVE_INFINITY; // a forecast always has data

  constructor(
    private readonly provider: ForecastProvider,
    private readonly repository: ForecastRepository,
    private readonly clock: Clock,
    private readonly settings: { days: number; ttlMs: number },
  ) {}

  get ttlMs() {
    return this.settings.ttlMs;
  }

  async refresh(location: Location) {
    const rows = await this.provider.fetchForecast(
      location,
      this.settings.days,
    );
    const fetchedAt = this.clock.now();
    await this.repository.saveWindow(
      location.id,
      rows,
      fetchedAt,
      localDate(fetchedAt, location.timezone),
    );
    return { hasData: true, fetchedAt };
  }

  async coverage(location: Location, from: string, to: string) {
    return (await this.repository.findRange(location.id, from, to)).length;
  }
}
