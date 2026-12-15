import { parseLocationQuery } from "../domain/location/locationQuery.js";
import type { GraphQLContext } from "./context.js";
import { toGraphQLError } from "./errors.js";
import { presentRankings } from "./presenters.js";

/** Thin on purpose: parse -> call the use case -> present. No business logic here. */
export const resolvers = {
  Query: {
    async activityRankings(
      _parent: unknown,
      args: { city: string; countryCode?: string | null },
      ctx: GraphQLContext,
    ) {
      try {
        const query = parseLocationQuery(args);
        return presentRankings(await ctx.rankActivities.execute(query));
      } catch (error) {
        throw toGraphQLError(error);
      }
    },
  },
};
