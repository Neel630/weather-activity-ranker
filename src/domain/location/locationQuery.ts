import { InvalidInputError } from "../../errors/index.js";
import type { LocationQuery } from "../../types/index.js";

export const normalizeCity = (city: string) =>
  city.normalize("NFKC").trim().replace(/\s+/g, " ");

/** Cache key: same place however it was typed ("  LISBON " == "lisbon"). */
export const locationQueryKey = ({ city, countryCode }: LocationQuery) =>
  `${normalizeCity(city).toLowerCase()}|${countryCode?.toUpperCase() ?? ""}`;

export function parseLocationQuery(input: {
  city: string;
  countryCode?: string | null;
}): LocationQuery {
  const city = normalizeCity(input.city);
  if (city.length < 2 || city.length > 100)
    throw new InvalidInputError("city must be between 2 and 100 characters");
  if (input.countryCode == null) return { city };
  if (!/^[A-Za-z]{2}$/.test(input.countryCode))
    throw new InvalidInputError("countryCode must be a 2-letter ISO code");
  return { city, countryCode: input.countryCode.toUpperCase() };
}
