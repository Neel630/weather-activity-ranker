import { createYoga } from "graphql-yoga";
import { schema } from "./graphql/schema.js";

export function createApp({ config }: { config: { port: number } }) {
  const yoga = createYoga<object, object>({
    schema,
    context: () => ({}),
    graphqlEndpoint: "/graphql",
    logging: false,
  });

  return { yoga };
}
