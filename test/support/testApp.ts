import { createApp } from "../../src/compositionRoot.js";
import { createSqliteStore } from "../../src/infrastructure/sqlite/sqliteStore.js";
import { testConfig } from "./builders.js";
import { FakeClock } from "./clock.js";
import { FakeUpstream } from "./fakeUpstream.js";

/** The real app wired over an in-memory SQLite store, a fake clock and a fake Open-Meteo. */
export function buildTestApp({ coastal = true, latencyMs = 0 } = {}) {
  const clock = new FakeClock();
  const upstream = new FakeUpstream(clock, latencyMs);
  upstream.coastal = coastal;
  const store = createSqliteStore(":memory:");
  const app = createApp({
    config: testConfig,
    store,
    clock,
    geocoder: upstream,
    forecastProvider: upstream,
    marineProvider: upstream,
  });
  return { clock, upstream, store, ...app };
}
