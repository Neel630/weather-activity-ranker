import { describe, expect, it } from "vitest";
import {
  assessWindow,
  type WindowStatusInput,
} from "../../../src/domain/freshness/windowStatus.js";
import { forecastDay } from "../../support/builders.js";
import { HOUR } from "../../support/clock.js";

const NOW = 10_000_000_000;
const forecastRows = (ageMs: number) => [
  { ...forecastDay(), fetchedAt: NOW - ageMs },
];
const marineRows = (ageMs: number) => [
  {
    date: "2026-12-12",
    waveHeightMax: 1,
    wavePeriodMax: 8,
    swellHeightMax: 1,
    swellPeriodMax: 9,
    fetchedAt: NOW - ageMs,
  },
];
const input = (over: Partial<WindowStatusInput> = {}): WindowStatusInput => ({
  now: NOW,
  forecastRows: forecastRows(HOUR),
  marineRows: marineRows(HOUR),
  marineSync: null,
  failed: [],
  forecastTtlMs: 3 * HOUR,
  marineTtlMs: 6 * HOUR,
  ...over,
});
const noMarine = { marineRows: [] };

describe("assessWindow", () => {
  it("fresh and complete: AVAILABLE, not stale, dataAsOf is the oldest fetch", () => {
    const s = assessWindow(input({ forecastRows: forecastRows(2 * HOUR) }));
    expect(s).toEqual({
      marineStatus: "AVAILABLE",
      stale: false,
      dataAsOf: NOW - 2 * HOUR,
    });
  });

  it("stale when forecast or marine data outlived its TTL, or a refresh failed", () => {
    expect(
      assessWindow(input({ forecastRows: forecastRows(4 * HOUR) })).stale,
    ).toBe(true);
    expect(
      assessWindow(input({ marineRows: marineRows(7 * HOUR) })).stale,
    ).toBe(true);
    expect(assessWindow(input({ failed: ["forecast"] })).stale).toBe(true);
  });

  it("NOT_COASTAL when we asked and there is no ocean data: not stale, and dataAsOf ignores marine", () => {
    const s = assessWindow(
      input({
        ...noMarine,
        marineSync: {
          lastAttemptAt: 1,
          lastSuccessAt: 1,
          lastError: null,
          hasData: false,
        },
      }),
    );
    expect(s).toMatchObject({
      marineStatus: "NOT_COASTAL",
      stale: false,
      dataAsOf: NOW - HOUR,
    });
  });

  it("UNAVAILABLE (and stale) when we could not find out", () => {
    expect(
      assessWindow(input({ ...noMarine, marineSync: null })),
    ).toMatchObject({ marineStatus: "UNAVAILABLE", stale: true });
  });
});
