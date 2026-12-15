import type { LocationQuery } from "../types/index.js";

export type ErrorCode =
  | "LOCATION_NOT_FOUND"
  | "WEATHER_UNAVAILABLE"
  | "BAD_USER_INPUT";

/** Errors the app expects and can describe to a caller. Anything else is a bug and gets masked. */
export abstract class AppError extends Error {
  abstract readonly code: ErrorCode;
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidInputError extends AppError {
  readonly code = "BAD_USER_INPUT" as const;
}

export class LocationNotFoundError extends AppError {
  readonly code = "LOCATION_NOT_FOUND" as const;
  constructor(query: LocationQuery) {
    super(
      `No place found matching "${query.city}"${query.countryCode ? ` in ${query.countryCode}` : ""}`,
    );
  }
}

export class WeatherUnavailableError extends AppError {
  readonly code = "WEATHER_UNAVAILABLE" as const;
}
