import { describe, expect, it } from "vitest";
import {
  indoorScorer,
  outdoorScorer,
  skiingScorer,
  surfingScorer,
} from "../../../src/domain/scoring/activities/index.js";
import {
  emptyForecastDay,
  forecastDay,
  marineDay,
} from "../../support/builders.js";

const avail = { marineStatus: "AVAILABLE" } as const;
const ski = (over = {}) =>
  skiingScorer.score({ forecast: forecastDay(over) }, avail);
const outdoor = (over = {}) =>
  outdoorScorer.score({ forecast: forecastDay(over) }, avail);
const indoor = (over = {}) =>
  indoorScorer.score({ forecast: forecastDay(over) }, avail);

describe("skiing", () => {
  it("powder day scores high, warm slushy day ~0, and no snow base is a hard cap", () => {
    const powder = ski({
      tempMax: -6,
      tempMin: -12,
      snowDepthMax: 0.8,
      snowfallSum: 15,
    });
    const slush = ski({
      tempMax: 9,
      tempMin: 3,
      snowDepthMax: 0.05,
      precipSum: 6,
    });
    const coldDry = ski({ tempMax: -8, tempMin: -14, snowDepthMax: 0 });
    expect(powder.score).toBeGreaterThanOrEqual(90);
    expect(slush.score).toBeLessThanOrEqual(10);
    expect(coldDry.score).toBe(0); // perfect temperatures can't rescue a day with no snow
    expect(powder.reasons.join(" ")).toMatch(/fresh snow/);
  });

  it("gale-force gusts close the lifts", () => {
    const base = { tempMax: -6, tempMin: -12, snowDepthMax: 0.8 };
    const calm = ski({ ...base, gustMax: 20 });
    const gale = ski({ ...base, gustMax: 85 });
    expect(gale.score).toBeLessThan(calm.score / 2);
    expect(gale.reasons[0]).toMatch(/gusts/i);
  });

  it("with no snow depth, falls back to a capped snowfall proxy", () => {
    const r = ski({
      tempMax: -6,
      tempMin: -12,
      snowDepthMax: null,
      snowfallSum: 30,
    });
    expect(r.score).toBeGreaterThan(0);
    expect(r.score).toBeLessThanOrEqual(65);
  });

  it("does not blow up when the API gave us nothing", () => {
    const empty = emptyForecastDay();
    expect(skiingScorer.score({ forecast: empty }, avail)).toEqual({
      score: 0,
      reasons: ["No weather data available"],
    });
    expect(outdoorScorer.score({ forecast: empty }, avail).score).toBe(0);
  });
});

describe("surfing", () => {
  const surf = (forecast = {}, marine = {}) =>
    surfingScorer.score(
      { forecast: forecastDay(forecast), marine: marineDay(marine) },
      avail,
    );

  it("clean swell is great; flat and stormy are not", () => {
    expect(surf().score).toBeGreaterThanOrEqual(85);
    expect(
      surf({}, { swellHeightMax: 0.2, waveHeightMax: 0.3 }).score,
    ).toBeLessThanOrEqual(10);
    expect(
      surf(
        { windMax: 60, weatherCode: 95 },
        { swellHeightMax: 6, waveHeightMax: 6.5 },
      ).score,
    ).toBeLessThanOrEqual(5);
  });

  it("no wave data: 0 with a reason that says why", () => {
    const day = { forecast: forecastDay(), marine: null };
    const inland = surfingScorer.score(day, { marineStatus: "NOT_COASTAL" });
    expect(inland.score).toBe(0);
    expect(inland.reasons[0]).toMatch(/No ocean/);
    expect(
      surfingScorer.score(day, { marineStatus: "UNAVAILABLE" }).reasons[0],
    ).toMatch(/temporarily/);
  });
});

describe("outdoor sightseeing", () => {
  it("sunny mild day is excellent; heavy rain, thunderstorms and extreme heat are not", () => {
    expect(outdoor().score).toBeGreaterThanOrEqual(90);
    expect(
      outdoor({
        tempMax: 12,
        precipSum: 14,
        precipProbMax: 95,
        sunshineS: 3000,
      }).score,
    ).toBeLessThanOrEqual(20);
    expect(
      outdoor({ weatherCode: 95, precipSum: 10 }).score,
    ).toBeLessThanOrEqual(10);
    expect(outdoor({ tempMax: 39 }).score).toBeLessThanOrEqual(25);
  });
});

describe("indoor sightseeing", () => {
  it("rises as outdoor conditions fall, and is dented by travel-disrupting storms", () => {
    const wet = {
      tempMax: 11,
      precipSum: 14,
      precipProbMax: 95,
      sunshineS: 2000,
    };
    const sunny = indoor().score;
    const rainy = indoor(wet).score;
    const storm = indoor({ ...wet, gustMax: 100 }).score;
    expect(rainy).toBeGreaterThan(sunny + 40);
    expect(storm).toBeLessThan(rainy);
  });
});
