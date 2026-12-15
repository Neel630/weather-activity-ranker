// Building blocks shared by every activity scorer.
//
// A scorer is a handful of "factors" in [0,1]. Day score = 100 * product(factor ^ weight): a product (not an
// average) so a ski day with no snow, or a surf day with no waves, can't be rescued by pleasant temperatures.
// The weight softens factors we trust less. All curves and weights are tunable assumptions, not calibrated values.

export interface Factor {
  /** 0-1 suitability. */
  f: number;
  /** Exponent: <1 softens, >1 sharpens this factor's influence. */
  w: number;
  good?: string;
  bad?: string;
}
export interface FactorMessages {
  good?: string;
  bad?: string;
}

/** A missing input (null) yields no factor at all: unknown is neither good nor bad. */
export const factor = (
  value: number | null,
  w: number,
  messages: FactorMessages = {},
): Factor | null => (value === null ? null : { f: value, w, ...messages });

export interface Combined {
  /** 0-1 */
  raw: number;
  reasons: string[];
}

export function combine(
  factors: readonly (Factor | null)[],
  { badBelow = 0.6, goodFrom = 0.9, maxReasons = 3 } = {},
): Combined {
  const present = factors.filter((x): x is Factor => x !== null);
  if (!present.length)
    return { raw: 0, reasons: ["No weather data available"] };
  let product = 1;
  for (const x of present)
    product *= Math.pow(Math.min(1, Math.max(0, x.f)), x.w);
  const bad = present
    .filter((x) => x.f < badBelow && x.bad)
    .sort((a, b) => a.f - b.f)
    .map((x) => x.bad!);
  const good = present
    .filter((x) => x.f >= goodFrom && x.good)
    .map((x) => x.good!);
  return { raw: product, reasons: [...bad, ...good].slice(0, maxReasons) };
}

export const toScore = (raw: number) =>
  Math.round(Math.min(1, Math.max(0, raw)) * 100);

// Formatting / predicate helpers for reason strings (they must tolerate null: messages are built eagerly).
export const n1 = (x: number | null) =>
  x === null ? "?" : String(Math.round(x * 10) / 10);
export const r0 = (x: number | null) =>
  x === null ? "?" : String(Math.round(x));
export const above = (x: number | null, limit: number) =>
  x !== null && x > limit;

const THUNDERSTORM_CODES = new Set([95, 96, 99]); // WMO
/** `penalty` if there's a thunderstorm, 1 otherwise, null if the code is unknown. */
export const thunderstormFactor = (
  code: number | null,
  penalty: number,
): number | null =>
  code === null ? null : THUNDERSTORM_CODES.has(code) ? penalty : 1;
