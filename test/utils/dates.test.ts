import { expect, it } from "vitest";
import { localDate, windowDates } from "../../src/utils/dates.js";

it("localDate is the calendar date in the place, not on the server", () => {
  const t = Date.parse("2026-12-12T23:30:00Z");
  expect(localDate(t, "UTC")).toBe("2026-12-12");
  expect(localDate(t, "Asia/Kolkata")).toBe("2026-12-13"); // already tomorrow there
  expect(localDate(t, "America/Los_Angeles")).toBe("2026-12-12");
});

it("windowDates is consecutive across month and year boundaries", () => {
  expect(windowDates("2026-12-29", 5)).toEqual([
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
  ]);
});
