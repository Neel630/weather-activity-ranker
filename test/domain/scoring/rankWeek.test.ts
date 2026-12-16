import { describe, expect, it } from "vitest";
import { defaultScorers, rankWeek } from "../../../src/domain/scoring/index.js";
import { ACTIVITIES, type ActivityScorer } from "../../../src/types/index.js";
import { forecastDay, marineDay } from "../../support/builders.js";

const week = (...overrides: object[]) =>
  overrides.map((o, i) => ({
    date: `2026-12-1${2 + i}`,
    forecast: forecastDay(o),
    marine: marineDay(),
  }));
const avail = { marineStatus: "AVAILABLE" } as const;

describe("rankWeek", () => {
  it("orders activities best-first, ranks days 1..n, breaks ties toward the earlier day", () => {
    const out = rankWeek(
      week({}, { precipSum: 10, precipProbMax: 90, tempMax: 12 }, {}),
      avail,
    );
    expect(out.map((a) => a.rank)).toEqual([1, 2, 3, 4]);
    for (let i = 1; i < out.length; i++)
      expect(out[i - 1]!.weeklyScore).toBeGreaterThanOrEqual(
        out[i]!.weeklyScore,
      );
    const outdoor = out.find((a) => a.activity === "OUTDOOR_SIGHTSEEING")!;
    expect(outdoor.days.map((d) => d.date)).toEqual([
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
    ]); // chronological
    expect(outdoor.days.map((d) => d.rank)).toEqual([1, 3, 2]); // 12th and 14th tie -> earlier wins
    expect(outdoor.bestDay).toBe("2026-12-12");
  });

  it("the default registry covers every Activity, in order", () => {
    expect(defaultScorers.map((s) => s.activity)).toEqual([...ACTIVITIES]);
  });

  it("is open for extension: scorers are injected, so a custom activity needs no change to rankWeek", () => {
    const always50: ActivityScorer = {
      activity: "SKIING",
      score: () => ({ score: 50, reasons: ["stub"] }),
    };
    const out = rankWeek(week({}, {}), avail, [always50]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      activity: "SKIING",
      rank: 1,
      weeklyScore: 50,
      bestDay: "2026-12-12",
    });
  });

  it("handles an empty week", () => {
    expect(
      rankWeek([], avail).every(
        (a) => a.weeklyScore === 0 && a.bestDay === null,
      ),
    ).toBe(true);
  });
});
