import type {
  ActivityScorer,
  DayResult,
  ScoringContext,
  WeatherDay,
} from "../../../types/index.js";
import { interp, type Curve } from "../curves.js";
import {
  above,
  combine,
  factor,
  n1,
  r0,
  thunderstormFactor,
  toScore,
} from "../factors.js";

// Tuned for an intermediate surfer. Wind *direction* (on/offshore) needs coastline orientation we don't have.
const CURVES = {
  waveHeight: [
    [0, 0],
    [0.3, 0.05],
    [0.6, 0.35],
    [1, 0.8],
    [1.5, 1],
    [2.5, 1],
    [3.5, 0.7],
    [5, 0.2],
    [7, 0],
  ], // m
  wavePeriod: [
    [3, 0.2],
    [6, 0.5],
    [8, 0.8],
    [10, 0.95],
    [12, 1],
  ], // s
  wind: [
    [10, 1],
    [20, 0.85],
    [30, 0.55],
    [45, 0.2],
    [60, 0.05],
  ], // km/h
} satisfies Record<string, Curve>;

const THUNDERSTORM_PENALTY = 0.2;

export const surfingScorer: ActivityScorer = {
  activity: "SURFING",
  score(
    { forecast: w, marine: m }: WeatherDay,
    { marineStatus }: ScoringContext,
  ): DayResult {
    if (!m) {
      return {
        score: 0,
        reasons: [
          marineStatus === "UNAVAILABLE"
            ? "Wave data temporarily unavailable"
            : "No ocean nearby: no surf",
        ],
      };
    }
    // Prefer swell (organised, surfable energy) over total sea state (which includes wind chop).
    const height = m.swellHeightMax ?? m.waveHeightMax;
    const period = m.swellPeriodMax ?? m.wavePeriodMax;

    const { raw, reasons } = combine([
      factor(interp(height, CURVES.waveHeight), 1, {
        bad: above(height, 2.5)
          ? `Very large surf (${n1(height)} m): dangerous`
          : `Small surf (${n1(height)} m)`,
        good: `Good wave height (${n1(height)} m)`,
      }),
      factor(interp(period, CURVES.wavePeriod), 0.7, {
        bad: `Short period (${n1(period)} s): choppy, weak waves`,
        good: `Quality swell period (${n1(period)} s)`,
      }),
      factor(interp(w.windMax, CURVES.wind), 0.7, {
        bad: `Strong wind (${r0(w.windMax)} km/h)`,
        good: "Light winds",
      }),
      factor(thunderstormFactor(w.weatherCode, THUNDERSTORM_PENALTY), 1, {
        bad: "Thunderstorm risk",
      }),
    ]);
    return { score: toScore(raw), reasons };
  },
};
