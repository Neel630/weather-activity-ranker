import type { WeatherStore } from "../../ports/index.js";
import { openDatabase } from "./connection.js";
import { SqliteForecastRepository } from "./forecastRepository.js";
import { SqliteLocationRepository } from "./locationRepository.js";
import { SqliteMarineRepository } from "./marineRepository.js";
import { SqliteSyncStateRepository } from "./syncStateRepository.js";

/** Assembles the four repositories over one connection. */
export function createSqliteStore(file: string): WeatherStore {
  const db = openDatabase(file);
  return {
    locations: new SqliteLocationRepository(db),
    forecasts: new SqliteForecastRepository(db),
    marine: new SqliteMarineRepository(db),
    syncStates: new SqliteSyncStateRepository(db),
    async close() {
      db.close();
    },
  };
}
