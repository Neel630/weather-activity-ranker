import { expect, it } from "vitest";
import { WeatherSyncService } from "../../src/application/weatherSyncService.js";
import type { WeatherSource } from "../../src/application/sources/weatherSource.js";
import { createSqliteStore } from "../../src/infrastructure/sqlite/sqliteStore.js";
import { testConfig, place } from "../support/builders.js";
import { FakeClock } from "../support/clock.js";
import { windowDates } from "../../src/utils/dates.js";

// Open/Closed in action: a brand-new data feed plugs into the sync service without changing it.
it("WeatherSyncService treats any WeatherSource uniformly, and reports which ones failed", async () => {
  const clock = new FakeClock();
  const store = createSqliteStore(":memory:");
  await store.locations.save(place(), "x|", clock.now());
  const location = (await store.locations.findById(42))!;

  const calls: string[] = [];
  const airQuality: WeatherSource = {
    name: "forecast",
    ttlMs: 1000,
    emptyRecheckMs: Infinity,
    async refresh() {
      calls.push("ok");
      return { hasData: true, fetchedAt: clock.now() };
    },
    async coverage() {
      return 7;
    },
  };
  const tides: WeatherSource = {
    name: "marine",
    ttlMs: 1000,
    emptyRecheckMs: Infinity,
    async refresh() {
      calls.push("tides");
      throw new Error("tide service down");
    },
    async coverage() {
      return 0;
    },
  };
  const sync = new WeatherSyncService(
    [airQuality, tides],
    store.syncStates,
    clock,
    testConfig,
  );

  const failed = await sync.ensureFresh(location, windowDates("2026-12-12", 7));
  expect(failed).toEqual(["marine"]);
  expect(calls).toEqual(["ok", "tides"]);
  expect(await store.syncStates.get(42, "marine")).toMatchObject({
    lastError: "tide service down",
    lastSuccessAt: null,
  });
  expect(await store.syncStates.get(42, "forecast")).toMatchObject({
    lastError: null,
    hasData: true,
  });
});
