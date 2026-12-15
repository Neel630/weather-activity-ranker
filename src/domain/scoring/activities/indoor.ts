import type {
  ActivityScorer,
  DayResult,
  WeatherDay,
} from "../../../types/index.js";
import { interp, type Curve } from "../curves.js";
import { combine, factor, n1, r0, toScore } from "../factors.js";
import { assessOutdoor } from "./outdoor.js";

// Museums are open whatever the weather, so an absolute score would be flat and useless. Instead indoors is a fine
// baseline that improves the worse the outdoors is, minus a penalty when weather makes getting there a problem.
const BASELINE = 0.4;
const OUTDOOR_SWING = 0.6; // baseline + swing = 1.0 when outdoors is unusable

const CURVES = {
  travelGust: [
    [60, 1],
    [80, 0.7],
    [100, 0.3],
  ], // km/h
  travelSnow: [
    [0, 1],
    [15, 0.9],
    [30, 0.5],
  ], // cm
} satisfies Record<string, Curve>;

export const indoorScorer: ActivityScorer = {
  activity: "INDOOR_SIGHTSEEING",
  score(day: WeatherDay): DayResult {
    const outdoor = assessOutdoor(day);
    const w = day.forecast;
    const travel = combine(
      [
        factor(interp(w.gustMax, CURVES.travelGust), 1, {
          bad: `Dangerous winds (${r0(w.gustMax)} km/h) make travel hard`,
        }),
        factor(interp(w.snowfallSum, CURVES.travelSnow), 1, {
          bad: `Heavy snowfall (${n1(w.snowfallSum)} cm) disrupts travel`,
        }),
      ],
      { badBelow: 0.9 },
    );

    const reasons = [...travel.reasons];
    if (outdoor.raw < 0.5)
      reasons.push("Poor outdoor conditions: a good day to be inside");
    else if (outdoor.raw >= 0.85)
      reasons.push(
        "Great weather outside: indoor is a fallback, not the best use of the day",
      );
    else reasons.push("Mixed weather: indoor is a solid backup plan");

    return {
      score: toScore(
        (BASELINE + OUTDOOR_SWING * (1 - outdoor.raw)) * travel.raw,
      ),
      reasons: reasons.slice(0, 3),
    };
  },
};
