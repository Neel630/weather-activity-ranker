export type Point = readonly [x: number, y: number];
/** A piecewise-linear curve: points sorted by x. */
export type Curve = readonly Point[];

/** Interpolate along a curve, clamped at both ends. null in -> null out (missing data is not zero). */
export function interp(
  x: number | null | undefined,
  curve: Curve,
): number | null {
  if (x === null || x === undefined || Number.isNaN(x)) return null;
  if (x <= curve[0]![0]) return curve[0]![1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i]!;
    if (x <= x1) {
      const [x0, y0] = curve[i - 1]!;
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return curve[curve.length - 1]![1];
}
