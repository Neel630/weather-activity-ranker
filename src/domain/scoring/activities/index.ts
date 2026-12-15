import {
  ACTIVITIES,
  type Activity,
  type ActivityScorer,
} from "../../../types/index.js";
import { indoorScorer } from "./indoor.js";
import { outdoorScorer } from "./outdoor.js";
import { skiingScorer } from "./skiing.js";
import { surfingScorer } from "./surfing.js";

// Typed as Record<Activity, ...>: adding an Activity without a scorer is a compile error.
const REGISTRY: Record<Activity, ActivityScorer> = {
  SKIING: skiingScorer,
  SURFING: surfingScorer,
  OUTDOOR_SIGHTSEEING: outdoorScorer,
  INDOOR_SIGHTSEEING: indoorScorer,
};

/** The scorers the app uses, in tie-break order. */
export const defaultScorers: readonly ActivityScorer[] = ACTIVITIES.map(
  (a) => REGISTRY[a],
);

export { indoorScorer, outdoorScorer, skiingScorer, surfingScorer };
