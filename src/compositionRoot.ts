// The ONE place that knows concrete classes and wires them together (Dependency Inversion: everything else
// depends on interfaces).
import { createYoga } from "graphql-yoga";
import { schema } from "./graphql/schema.js";
import type { Config } from "./types/index.js";

export function createApp({
  config,
  store,
}: {
  config: Config;
  store: object;
}) {
  const yoga = createYoga<object, object>({
    schema,
    context: () => ({}),
    graphqlEndpoint: "/graphql",
    logging: false,
  });

  return { yoga };
}
