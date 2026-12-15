import type { WeatherStore } from "../ports/index.js";
import { createSqliteStore } from "./sqlite/sqliteStore.js";

/**
 * Factory: the one place that knows which database implementation a DATABASE_URL means. To add Postgres:
 *   1. implement the four repository ports in src/infrastructure/postgres/ (`pg`, $1 placeholders, its own schema),
 *   2. add `if (url.startsWith('postgres'))` below,
 *   3. run test/contract/store.contract.ts against it. Nothing else in the app changes.
 */
export function createStore(url: string): WeatherStore {
  if (url.startsWith("sqlite:"))
    return createSqliteStore(url.slice("sqlite:".length));
  throw new Error(
    `Unsupported DATABASE_URL "${url}" (supported: sqlite:<path>, sqlite::memory:)`,
  );
}
