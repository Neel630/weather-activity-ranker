import { GraphQLError } from "graphql";
import { AppError } from "../errors/index.js";

/** Expected errors become GraphQLErrors with a stable `code`; anything else is returned untouched so Yoga masks it. */
export function toGraphQLError(error: unknown): unknown {
  return error instanceof AppError
    ? new GraphQLError(error.message, { extensions: { code: error.code } })
    : error;
}
