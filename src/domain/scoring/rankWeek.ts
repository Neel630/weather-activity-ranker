import type {
  ActivityRanking,
  ActivityScorer,
  DatedWeatherDay,
  ScoringContext,
} from "../../types/index.js";
import { defaultScorers } from "./activities/index.js";

/**
 * Scores every day with every scorer (the scorers are injected, so adding an activity never touches this file).
 * Returns activities best-first by weekly score (mean of daily scores). Within an activity, days stay
 * chronological and carry a `rank` (1 = best day; ties go to the earlier day).
 */
export function rankWeek(
  days: readonly DatedWeatherDay[],
  context: ScoringContext,
  scorers: readonly ActivityScorer[] = defaultScorers,
): ActivityRanking[] {
  const perActivity = scorers.map((scorer, order) => {
    const scored = days.map((d) => ({
      date: d.date,
      ...scorer.score(d, context),
    }));
    const bestFirst = [...scored].sort(
      (a, b) => b.score - a.score || a.date.localeCompare(b.date),
    );
    const rankOf = new Map(bestFirst.map((d, i) => [d.date, i + 1]));
    const weeklyScore = scored.length
      ? Math.round(scored.reduce((sum, d) => sum + d.score, 0) / scored.length)
      : 0;
    return {
      order,
      activity: scorer.activity,
      weeklyScore,
      bestDay: bestFirst[0]?.date ?? null,
      days: scored.map(({ date, score, reasons }) => ({
        date,
        score,
        reasons,
        rank: rankOf.get(date)!,
      })),
    };
  });

  return perActivity
    .sort((a, b) => b.weeklyScore - a.weeklyScore || a.order - b.order)
    .map(({ order: _order, ...ranking }, i) => ({ ...ranking, rank: i + 1 }));
}
