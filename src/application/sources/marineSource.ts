import type {
  Clock,
  MarineProvider,
  MarineRepository,
} from "../../ports/index.js";
import type { Location } from "../../types/index.js";
import { localDate } from "../../utils/dates.js";
import type { WeatherSource } from "./weatherSource.js";

export class MarineSource implements WeatherSource {
  readonly name = "marine" as const;

  constructor(
    private readonly provider: MarineProvider,
    private readonly repository: MarineRepository,
    private readonly clock: Clock,
    private readonly settings: {
      days: number;
      ttlMs: number;
      emptyRecheckMs: number;
    },
  ) {}

  get ttlMs() {
    return this.settings.ttlMs;
  }
  get emptyRecheckMs() {
    return this.settings.emptyRecheckMs;
  }

  async refresh(location: Location) {
    const result = await this.provider.fetchMarine(
      location,
      this.settings.days,
    );
    const fetchedAt = this.clock.now();
    // "No ocean here" is stored as an empty window + hasData=false, so we remember we already asked.
    await this.repository.saveWindow(
      location.id,
      result.rows,
      fetchedAt,
      localDate(fetchedAt, location.timezone),
    );
    return { hasData: result.available, fetchedAt };
  }

  async coverage(location: Location, from: string, to: string) {
    return (await this.repository.findRange(location.id, from, to)).length;
  }
}
