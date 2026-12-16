import { expect, it } from "vitest";
import { interp } from "../../../src/domain/scoring/curves.js";

it("interp clamps, interpolates and passes null through", () => {
  const curve = [
    [0, 0],
    [10, 1],
  ] as const;
  expect(interp(-5, curve)).toBe(0);
  expect(interp(5, curve)).toBe(0.5);
  expect(interp(50, curve)).toBe(1);
  expect(interp(null, curve)).toBeNull();
  expect(interp(undefined, curve)).toBeNull();
});
