import type { Location } from './location.js';
import type { ActivityRanking } from './scoring.js';
import type { WindowDay } from './window.js';

/** The use case's answer: rankings plus the stored facts and data quality behind them. */
export interface ActivityRankingsResult {
  location: Location;
  dataAsOf: number; // epoch ms
  stale: boolean;
  rankings: ActivityRanking[];
  days: WindowDay[];
}
