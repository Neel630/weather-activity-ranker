import { defaultScorers } from "../domain/scoring/activities/index.js";
import { rankWeek } from "../domain/scoring/rankWeek.js";
import type {
  ActivityRankingsResult,
  ActivityScorer,
  LocationQuery,
} from "../types/index.js";
import type { WeatherWindowProvider } from "./weatherWindowService.js";

export interface RankActivitiesUseCase {
  execute(query: LocationQuery): Promise<ActivityRankingsResult>;
}

/** The one thing the API does: get the window, score it. Both collaborators are injected. */
export class RankActivities implements RankActivitiesUseCase {
  constructor(
    private readonly windows: WeatherWindowProvider,
    private readonly scorers: readonly ActivityScorer[] = defaultScorers,
  ) {}

  async execute(query: LocationQuery): Promise<ActivityRankingsResult> {
    const window = await this.windows.getWindow(query);
    return {
      location: window.location,
      dataAsOf: window.dataAsOf,
      stale: window.stale,
      days: window.days,
      rankings: rankWeek(
        window.days,
        { marineStatus: window.marineStatus },
        this.scorers,
      ),
    };
  }
}
