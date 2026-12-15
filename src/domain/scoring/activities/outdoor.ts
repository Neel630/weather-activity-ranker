import type {
  ActivityScorer,
  DayResult,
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
  type Combined,
} from "../factors.js";

const CURVES = {
  tempMax: [
    [-10, 0],
    [-2, 0.2],
    [5, 0.5],
    [12, 0.85],
    [17, 1],
    [26, 1],
    [31, 0.7],
    [36, 0.3],
    [42, 0],
  ],
  rain: [
    [0, 1],
    [1, 0.85],
    [3, 0.6],
    [8, 0.25],
    [15, 0.05],
  ], // mm
  rainChance: [
    [0, 1],
    [30, 0.95],
    [60, 0.8],
    [100, 0.55],
  ], // %
  snowfall: [
    [0, 1],
    [2, 0.85],
    [10, 0.3],
    [20, 0.05],
  ], // cm
  gust: [
    [25, 1],
    [45, 0.75],
    [65, 0.35],
    [85, 0],
  ], // km/h
  sunshine: [
    [0, 0.6],
    [0.3, 0.8],
    [0.6, 0.95],
    [1, 1],
  ], // share of daylight with sun
} satisfies Record<string, Curve>;

const THUNDERSTORM_PENALTY = 0.15;

/** 0-1 "how nice is it outside". Exposed because indoor sightseeing is defined relative to it. */
export function assessOutdoor({ forecast: w }: WeatherDay): Combined {
  const sunshineShare =
    w.sunshineS !== null && w.daylightS ? w.sunshineS / w.daylightS : null;
  return combine([
    factor(interp(w.tempMax, CURVES.tempMax), 1, {
      bad: above(w.tempMax, 20)
        ? `Too hot (high ${n1(w.tempMax)}°C)`
        : `Cold (high ${n1(w.tempMax)}°C)`,
      good: `Comfortable temperature (high ${n1(w.tempMax)}°C)`,
    }),
    factor(interp(w.precipSum, CURVES.rain), 1.2, {
      bad: `Rain (${n1(w.precipSum)} mm)`,
      good: "Dry",
    }),
    factor(interp(w.precipProbMax, CURVES.rainChance), 0.4, {
      bad: `High chance of precipitation (${r0(w.precipProbMax)}%)`,
    }),
    factor(interp(w.snowfallSum, CURVES.snowfall), 0.8, {
      bad: `Heavy snowfall (${n1(w.snowfallSum)} cm)`,
    }),
    factor(interp(w.gustMax, CURVES.gust), 0.7, {
      bad: `Strong gusts (${r0(w.gustMax)} km/h)`,
      good: "Light wind",
    }),
    factor(interp(sunshineShare, CURVES.sunshine), 0.5, {
      bad: "Overcast all day",
      good: "Plenty of sunshine",
    }),
    factor(thunderstormFactor(w.weatherCode, THUNDERSTORM_PENALTY), 1, {
      bad: "Thunderstorms",
    }),
  ]);
}

export const outdoorScorer: ActivityScorer = {
  activity: "OUTDOOR_SIGHTSEEING",
  score(day: WeatherDay): DayResult {
    const { raw, reasons } = assessOutdoor(day);
    return { score: toScore(raw), reasons };
  },
};
