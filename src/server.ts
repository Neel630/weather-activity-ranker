import http from "node:http";
import { loadConfig } from "./config/loadConfig.js";
import { createApp } from "./compositionRoot.js";
import { createStore } from "./infrastructure/storeFactory.js";
import { createOpenMeteoProviders } from "./infrastructure/openMeteo/index.js";

const config = loadConfig();
const store = createStore(config.databaseUrl);
const openMeteo = createOpenMeteoProviders({
  timeoutMs: config.requestTimeoutMs,
  maxMarineDistanceKm: config.maxMarineDistanceKm,
});

const { yoga } = createApp({
  config,
  store,
  geocoder: openMeteo.geocoder,
  forecastProvider: openMeteo.forecast,
  marineProvider: openMeteo.marine,
});

const server = http.createServer(yoga);
server.listen(config.port, () =>
  console.log(
    `GraphQL on http://localhost:${config.port}/graphql (${config.databaseUrl})`,
  ),
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close();
    void store.close().finally(() => process.exit(0));
  });
}
