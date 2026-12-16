import type { Clock } from "../../src/ports/index.js";

export const T0 = Date.parse("2026-12-12T10:00:00Z");
export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export class FakeClock implements Clock {
  constructor(private t = T0) {}
  now() {
    return this.t;
  }
  advance(ms: number) {
    this.t += ms;
  }
}
