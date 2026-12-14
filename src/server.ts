import http from "node:http";
import { loadConfig } from "./config/loadConfig.js";
import { createApp } from "./compositionRoot.js";

const config = loadConfig();

const { yoga } = createApp({
  config,
});

const server = http.createServer(yoga);
server.listen(config.port, () =>
  console.log(`GraphQL on http://localhost:${config.port}/graphql `),
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close();
    process.exit(0);
  });
}
