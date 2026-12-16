import { describe, expect, it } from "vitest";
import {
  locationQueryKey,
  parseLocationQuery,
} from "../../../src/domain/location/locationQuery.js";
import { InvalidInputError } from "../../../src/errors/index.js";

describe("parseLocationQuery", () => {
  it("trims, collapses whitespace and upper-cases the country code", () => {
    expect(
      parseLocationQuery({ city: "  New   York ", countryCode: "us" }),
    ).toEqual({ city: "New York", countryCode: "US" });
    expect(parseLocationQuery({ city: "Lisbon", countryCode: null })).toEqual({
      city: "Lisbon",
    });
  });

  it("rejects bad input with a typed error", () => {
    expect(() => parseLocationQuery({ city: "x" })).toThrow(InvalidInputError);
    expect(() => parseLocationQuery({ city: "a".repeat(101) })).toThrow(
      /between 2 and 100/,
    );
    expect(() =>
      parseLocationQuery({ city: "Lisbon", countryCode: "PRT" }),
    ).toThrow(/2-letter/);
  });
});

it("locationQueryKey ignores case and spacing but not the country", () => {
  expect(locationQueryKey({ city: "  LISBON " })).toBe(
    locationQueryKey({ city: "lisbon" }),
  );
  expect(locationQueryKey({ city: "Springfield", countryCode: "US" })).not.toBe(
    locationQueryKey({ city: "Springfield", countryCode: "GB" }),
  );
});
