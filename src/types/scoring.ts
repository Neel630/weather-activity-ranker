import type { ForecastDay, MarineDay, MarineStatus } from "./weather.js";

/** Adding an activity starts here (see README "Extending"). */
export const ACTIVITIES = [
  "SKIING",
  "SURFING",
  "OUTDOOR_SIGHTSEEING",
  "INDOOR_SIGHTSEEING",
] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** What a scorer sees about one day. */
export interface WeatherDay {
  forecast: ForecastDay;
  marine?: MarineDay | null;
}
export interface DatedWeatherDay extends WeatherDay {
  date: string;
}

/** Context shared by all scorers for one request. */
export interface ScoringContext {
  marineStatus: MarineStatus;
}

export interface DayResult {
  /** 0-100, higher is better. */
  score: number;
  /** Main reasons behind the score, limiting factors first. */
  reasons: string[];
}

/** Strategy: how good is one day for one activity. */
export interface ActivityScorer {
  readonly activity: Activity;
  score(day: WeatherDay, context: ScoringContext): DayResult;
}

export interface DayScore extends DayResult {
  date: string;
  /** 1 = best day of the week for this activity (ties go to the earlier day). */
  rank: number;
}

export interface ActivityRanking {
  activity: Activity;
  /** 1 = best activity for this location this week. */
  rank: number;
  /** Mean of the daily scores. */
  weeklyScore: number;
  bestDay: string | null;
  days: DayScore[];
}
