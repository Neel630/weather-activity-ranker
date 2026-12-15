import type { RankActivitiesUseCase } from "../application/rankActivities.js";

/** Per-request dependencies for resolvers (dependency injection, instead of module-level singletons). */
export interface GraphQLContext {
  rankActivities: RankActivitiesUseCase;
}
