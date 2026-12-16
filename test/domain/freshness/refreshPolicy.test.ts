import { describe, expect, it } from "vitest";
import {
  assessRefresh,
  type RefreshPolicyInput,
} from "../../../src/domain/freshness/refreshPolicy.js";
import type { SyncState } from "../../../src/types/index.js";
import { HOUR, MIN } from "../../support/clock.js";

const NOW = 10_000_000_000;
const state = (over: Partial<SyncState> = {}): SyncState => ({
  lastAttemptAt: NOW - 4 * HOUR,
  lastSuccessAt: NOW - 4 * HOUR,
  lastError: null,
  hasData: true,
  ...over,
});
const assess = (over: Partial<RefreshPolicyInput> = {}) =>
  assessRefresh({
    now: NOW,
    state: state(),
    ttlMs: 3 * HOUR,
    emptyRecheckMs: 30 * 24 * HOUR,
    retryCooldownMs: MIN,
    minRefreshIntervalMs: 5 * MIN,
    ...over,
  });

describe("assessRefresh", () => {
  it("REFRESH when never fetched (no state, or only failures)", () => {
    expect(assess({ state: null })).toBe("REFRESH");
    expect(
      assess({
        state: state({
          lastSuccessAt: null,
          lastError: "x",
          lastAttemptAt: NOW - 10 * MIN,
        }),
      }),
    ).toBe("REFRESH");
  });

  it("REFRESH once older than the TTL, otherwise falls through to the coverage check", () => {
    expect(assess()).toBe("REFRESH"); // 4h > 3h
    expect(assess({ state: state({ lastSuccessAt: NOW - 2 * HOUR }) })).toBe(
      "CHECK_COVERAGE",
    );
  });

  it("KEEP inside the retry cooldown after a failure, even with stale data", () => {
    expect(
      assess({
        state: state({ lastError: "down", lastAttemptAt: NOW - 30_000 }),
      }),
    ).toBe("KEEP");
    expect(
      assess({
        state: state({ lastError: "down", lastAttemptAt: NOW - 2 * MIN }),
      }),
    ).toBe("REFRESH");
  });

  it("KEEP for a very recent success: the minimum refresh interval stops coverage-driven loops", () => {
    expect(assess({ state: state({ lastSuccessAt: NOW - MIN }) })).toBe("KEEP");
  });

  it('"no data here" is remembered until the long re-check interval', () => {
    const none = (ago: number) =>
      state({ hasData: false, lastSuccessAt: NOW - ago });
    expect(assess({ state: none(10 * 24 * HOUR) })).toBe("KEEP");
    expect(assess({ state: none(31 * 24 * HOUR) })).toBe("REFRESH");
  });
});
