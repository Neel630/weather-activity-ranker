import { createSqliteStore } from "../../src/infrastructure/sqlite/sqliteStore.js";
import { createStore } from "../../src/infrastructure/storeFactory.js";
import { expect, it } from "vitest";
import { runStoreContract } from "../contract/store.contract.js";

runStoreContract("sqlite", () => createSqliteStore(":memory:"));

// A Postgres adapter would be added the same way, gated on a database being available:
//   runStoreContract('postgres', () => createPostgresStore(process.env.TEST_DATABASE_URL!));

it("storeFactory picks the adapter from the URL scheme and rejects unknown ones", async () => {
  const store = createStore("sqlite::memory:");
  expect(await store.locations.findById(1)).toBeNull();
  await store.close();
  expect(() => createStore("mysql://x")).toThrow(/Unsupported DATABASE_URL/);
});
