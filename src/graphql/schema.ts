import { createSchema } from "graphql-yoga";
import type { GraphQLContext } from "./context.js";
import { resolvers } from "./resolvers.js";
import { typeDefs } from "./typeDefs.js";

export const schema = createSchema<GraphQLContext>({ typeDefs, resolvers });
