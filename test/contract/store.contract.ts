// The behaviour every WeatherStore adapter must have, one describe block per repository port.
// To test a new adapter (e.g. Postgres) add one `runStoreContract(name, factory)` call.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { WeatherStore } from "../../src/ports/index.js";
import { forecastDay, marineDay, place } from "../support/builders.js";

export function runStoreContract(
  name: string,
  factory: () => Promise<WeatherStore> | WeatherStore,
) {
  describe(`WeatherStore contract: ${name}`, () => {
    let store: WeatherStore;
    beforeEach(async () => {
      store = await factory();
    });
    afterEach(async () => {
      await store.close();
    });

    describe("LocationRepository", () => {
      it("saves a place, finds it by query key and id, and upserts on a second save", async () => {
        expect(await store.locations.findByQueryKey("lisbon|")).toBeNull();
        await store.locations.save(place(), "lisbon|", 1000);
        expect(await store.locations.findByQueryKey("lisbon|")).toMatchObject({
          id: 42,
          name: "Lisbon",
          countryCode: "PT",
          timezone: "UTC",
          lastRequestedAt: 1000,
        });
        await store.locations.save(place({ name: "Lisboa" }), "lisbon|", 2000);
        expect((await store.locations.findById(42))?.name).toBe("Lisboa");
        expect(await store.locations.findById(999)).toBeNull();
      });

      it("tracks last-requested time and lists recently requested places, most recent first", async () => {
        await store.locations.save(place({ id: 1, name: "A" }), "a|", 1000);
        await store.locations.save(place({ id: 2, name: "B" }), "b|", 2000);
        await store.locations.touch(1, 3000);
        expect(
          (await store.locations.findRequestedSince(0)).map((l) => l.id),
        ).toEqual([1, 2]);
        expect(
          (await store.locations.findRequestedSince(2500)).map((l) => l.id),
        ).toEqual([1]);
      });
    });

    describe("ForecastRepository", () => {
      beforeEach(async () => {
        await store.locations.save(place(), "x|", 1);
      });

      it("upserts by (location, date), returns inclusive ascending ranges, and prunes the past", async () => {
        const days = ["2026-12-11", "2026-12-12", "2026-12-13"].map((date) =>
          forecastDay({ date, tempMax: 10 }),
        );
        await store.forecasts.saveWindow(42, days, 5000, "2026-12-11");
        expect(
          (await store.forecasts.findRange(42, "2026-12-11", "2026-12-13")).map(
            (r) => r.date,
          ),
        ).toEqual(days.map((d) => d.date));

        await store.forecasts.saveWindow(
          42,
          [
            forecastDay({
              date: "2026-12-12",
              tempMax: 99,
              snowDepthMax: null,
            }),
          ],
          6000,
          "2026-12-12",
        );
        const rows = await store.forecasts.findRange(
          42,
          "2026-12-11",
          "2026-12-13",
        );
        expect(rows.map((r) => r.date)).toEqual(["2026-12-12", "2026-12-13"]); // 12-11 pruned
        expect(rows[0]).toMatchObject({
          tempMax: 99,
          snowDepthMax: null,
          fetchedAt: 6000,
        }); // overwritten; null preserved
        expect(rows[1]!.fetchedAt).toBe(5000);
        expect(
          await store.forecasts.findRange(42, "2026-12-13", "2026-12-13"),
        ).toHaveLength(1);
      });
    });

    describe("MarineRepository", () => {
      beforeEach(async () => {
        await store.locations.save(place(), "x|", 1);
      });

      it("stores rows and clears them when saved empty", async () => {
        await store.marine.saveWindow(
          42,
          [
            marineDay({ date: "2026-12-12" }),
            marineDay({ date: "2026-12-13" }),
          ],
          5000,
          "2026-12-12",
        );
        expect(
          await store.marine.findRange(42, "2026-12-12", "2026-12-13"),
        ).toHaveLength(2);
        await store.marine.saveWindow(42, [], 6000, "2026-12-12");
        expect(
          await store.marine.findRange(42, "2026-12-12", "2026-12-13"),
        ).toEqual([]);
      });
    });

    describe("SyncStateRepository", () => {
      beforeEach(async () => {
        await store.locations.save(place(), "x|", 1);
      });

      it("success clears the error; failure never erases the last success or hasData", async () => {
        expect(await store.syncStates.get(42, "marine")).toBeNull();
        await store.syncStates.recordSuccess(42, "marine", 1000, false);
        await store.syncStates.recordFailure(42, "marine", 2000, "boom");
        expect(await store.syncStates.get(42, "marine")).toEqual({
          lastAttemptAt: 2000,
          lastSuccessAt: 1000,
          lastError: "boom",
          hasData: false,
        });
        await store.syncStates.recordSuccess(42, "marine", 3000, true);
        expect(await store.syncStates.get(42, "marine")).toEqual({
          lastAttemptAt: 3000,
          lastSuccessAt: 3000,
          lastError: null,
          hasData: true,
        });
      });

      it("a failure before any success leaves lastSuccessAt null; sources are independent", async () => {
        await store.syncStates.recordFailure(42, "forecast", 500, "down");
        expect(await store.syncStates.get(42, "forecast")).toMatchObject({
          lastSuccessAt: null,
          lastError: "down",
        });
        expect(await store.syncStates.get(42, "marine")).toBeNull();
      });
    });
  });
}
