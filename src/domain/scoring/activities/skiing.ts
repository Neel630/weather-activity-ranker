import type {
  ActivityScorer,
  WeatherDay,
  DayResult,
} from "../../../types/index.js";
import { interp, type Curve } from "../curves.js";
import { above, combine, factor, n1, r0, toScore } from "../factors.js";

const CURVES = {
  snowBase: [
    [0, 0],
    [0.1, 0.2],
    [0.3, 0.6],
    [0.6, 0.9],
    [1, 1],
  ], // m of snow on the ground
  snowfallProxy: [
    [0, 0],
    [20, 0.5],
  ], // cm, only if depth is unknown
  tempMax: [
    [-30, 0.3],
    [-20, 0.7],
    [-12, 1],
    [-1, 1],
    [2, 0.85],
    [5, 0.55],
    [8, 0.25],
    [12, 0.05],
  ],
  tempMin: [
    [-35, 0],
    [-28, 0.35],
    [-20, 0.8],
    [-14, 1],
  ],
  gust: [
    [30, 1],
    [50, 0.75],
    [70, 0.35],
    [90, 0.05],
  ], // km/h: lifts close
  freshSnow: [
    [0, 0],
    [3, 0.3],
    [15, 1],
  ], // cm
} satisfies Record<string, Curve>;

const FRESH_SNOW_BONUS = 0.15;

export const skiingScorer: ActivityScorer = {
  activity: "SKIING",
  score({ forecast: w }: WeatherDay): DayResult {
    const depth = w.snowDepthMax;
    // Snow base is the gate. If the model gives no depth, fall back to a weak snowfall proxy capped at 0.5.
    const base =
      depth !== null
        ? interp(depth, CURVES.snowBase)
        : w.snowfallSum !== null
          ? Math.min(0.5, interp(w.snowfallSum, CURVES.snowfallProxy) ?? 0)
          : null;
    const warm = above(w.tempMax, -1);

    const { raw, reasons } = combine([
      factor(base, 1.2, {
        good:
          depth !== null
            ? `Solid snow base (${n1(depth * 100)} cm)`
            : undefined,
        bad:
          depth !== null
            ? `Thin or no snow cover (${n1(depth * 100)} cm)`
            : "Snow depth unavailable, little recent snowfall",
      }),
      factor(interp(w.tempMax, CURVES.tempMax), 1, {
        bad: warm
          ? `Too warm (high ${n1(w.tempMax)}°C): soft, slushy snow`
          : `Bitterly cold (high ${n1(w.tempMax)}°C)`,
        good: `Good snow temperatures (high ${n1(w.tempMax)}°C)`,
      }),
      factor(interp(w.tempMin, CURVES.tempMin), 0.5, {
        bad: `Dangerously cold (low ${n1(w.tempMin)}°C)`,
      }),
      factor(interp(w.gustMax, CURVES.gust), 0.8, {
        bad: `Strong gusts (${r0(w.gustMax)} km/h): lift closures likely`,
        good: "Calm enough for lifts",
      }),
    ]);

    // Fresh snow is a bonus on top of an already skiable day; it can't create a ski day from nothing.
    const fresh = interp(w.snowfallSum, CURVES.freshSnow) ?? 0;
    if (fresh >= 0.3)
      reasons.splice(
        Math.min(1, reasons.length),
        0,
        `${n1(w.snowfallSum)} cm of fresh snow`,
      );
    return {
      score: toScore(raw * (1 + FRESH_SNOW_BONUS * fresh)),
      reasons: reasons.slice(0, 3),
    };
  },
};
