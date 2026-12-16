import { beforeEach, describe, expect, it } from "vitest";
import { DAY, HOUR, MIN } from "../support/clock.js";
import { buildTestApp } from "../support/testApp.js";

let t: ReturnType<typeof buildTestApp>;
const get = (city: string, countryCode?: string) =>
  t.windows.getWindow({ city, countryCode });
beforeEach(() => {
  t = buildTestApp();
});

describe("freshness", () => {
  it("first request geocodes and fetches both sources; repeats within the TTL are served from the store", async () => {
    const a = await get("Lisbon");
    expect(a.days).toHaveLength(7);
    expect(a.marineStatus).toBe("AVAILABLE");
    expect(a.stale).toBe(false);
    expect(t.upstream.calls).toEqual({ geocode: 1, forecast: 1, marine: 1 });
    await get("Lisbon");
    await get("  LISBON ");
    expect(t.upstream.calls).toEqual({ geocode: 1, forecast: 1, marine: 1 });
  });

  it("refreshes each source independently once its own TTL has passed", async () => {
    await get("Lisbon");
    t.clock.advance(2 * HOUR);
    await get("Lisbon");
    expect(t.upstream.calls.forecast).toBe(1);
    t.clock.advance(2 * HOUR); // 4h: past the 3h forecast TTL, inside the 6h marine TTL
    await get("Lisbon");
    expect(t.upstream.calls.forecast).toBe(2);
    expect(t.upstream.calls.marine).toBe(1);
  });

  it("refreshes at local midnight even inside the TTL, because the 7-day window moved", async () => {
    t.clock.advance(13.5 * HOUR); // 23:30 UTC (the fake place is in UTC)
    await get("Lisbon");
    t.clock.advance(40 * MIN); // 00:10 next day
    const w = await get("Lisbon");
    expect(t.upstream.calls.forecast).toBe(2);
    expect(w.days).toHaveLength(7);
    expect(w.days[0]!.date).toBe("2026-12-13");
  });

  it("concurrent requests for a cold city share one upstream call per source", async () => {
    t = buildTestApp({ latencyMs: 10 });
    await Promise.all(Array.from({ length: 8 }, () => get("Lisbon")));
    expect(t.upstream.calls).toEqual({ geocode: 1, forecast: 1, marine: 1 });
  });
});

describe("failure handling", () => {
  it("upstream failure with cached data: serves stale, flags it, and respects the retry cooldown", async () => {
    await get("Lisbon");
    t.clock.advance(4 * HOUR);
    t.upstream.failForecast = true;
    const w = await get("Lisbon");
    expect(w.stale).toBe(true);
    expect(w.days).toHaveLength(7);
    expect(t.upstream.calls.forecast).toBe(2);
    t.clock.advance(30_000);
    await get("Lisbon"); // inside the 60s cooldown: no new attempt
    expect(t.upstream.calls.forecast).toBe(2);
    t.clock.advance(2 * MIN);
    t.upstream.failForecast = false;
    const ok = await get("Lisbon");
    expect(t.upstream.calls.forecast).toBe(3);
    expect(ok.stale).toBe(false);
  });

  it("upstream failure with nothing cached is an error, not an empty answer", async () => {
    t.upstream.failForecast = true;
    await expect(get("Lisbon")).rejects.toMatchObject({
      code: "WEATHER_UNAVAILABLE",
    });
  });

  it("a marine failure alone does not fail the request: surfing becomes UNAVAILABLE and the answer is flagged stale", async () => {
    t.upstream.failMarine = true;
    const w = await get("Lisbon");
    expect(w.marineStatus).toBe("UNAVAILABLE");
    expect(w.stale).toBe(true);
    expect(w.days).toHaveLength(7);
  });
});

describe("location resolution", () => {
  it("geocoder outage surfaces as WEATHER_UNAVAILABLE, not an internal error", async () => {
    t.upstream.failGeocode = true;
    await expect(get("Lisbon")).rejects.toMatchObject({
      code: "WEATHER_UNAVAILABLE",
    });
  });

  it("unknown place -> LOCATION_NOT_FOUND", async () => {
    await expect(get("Nowhere")).rejects.toMatchObject({
      code: "LOCATION_NOT_FOUND",
    });
  });

  it("passes the country hint to the geocoder and keeps different hints apart", async () => {
    const a = await get("Springfield", "US");
    expect(a.location.countryCode).toBe("US");
    await get("Springfield", "US");
    expect(t.upstream.calls.geocode).toBe(1);
    await get("Springfield", "GB");
    expect(t.upstream.calls.geocode).toBe(2);
  });
});

describe("inland places", () => {
  it("marine is checked once, remembered as NOT_COASTAL, and re-checked only after 30 days", async () => {
    t = buildTestApp({ coastal: false });
    const w = await get("Vienna");
    expect(w.marineStatus).toBe("NOT_COASTAL");
    expect(w.stale).toBe(false);
    for (let i = 0; i < 5; i++) {
      t.clock.advance(4 * HOUR);
      await get("Vienna");
    }
    expect(t.upstream.calls.marine).toBe(1);
    t.clock.advance(31 * DAY);
    await get("Vienna");
    expect(t.upstream.calls.marine).toBe(2);
  });
});
