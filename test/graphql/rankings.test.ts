import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "../../src/types/index.js";
import { typeDefs } from "../../src/graphql/typeDefs.js";
import { buildTestApp } from "../support/testApp.js";

const QUERY = `query($city: String!, $cc: String) { activityRankings(city: $city, countryCode: $cc) {
  location { name countryCode timezone }
  stale dataAsOf
  rankings { activity rank weeklyScore bestDay days { date score rank reasons } }
  weather { date tempMaxC swellHeightM sunshineHours }
} }`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function gql(
  t: ReturnType<typeof buildTestApp>,
  variables: Record<string, unknown>,
): Promise<any> {
  const res = await t.yoga.fetch("http://localhost/graphql", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables }),
  });
  return res.json();
}

describe("activityRankings", () => {
  it("returns 4 activities x 7 days, ordered, with the weather behind them", async () => {
    const t = buildTestApp();
    const { data, errors } = await gql(t, { city: "Lisbon", cc: "pt" });
    expect(errors).toBeUndefined();
    const r = data.activityRankings;
    expect(r.location.countryCode).toBe("PT");
    expect(r.rankings.map((x: { rank: number }) => x.rank)).toEqual([
      1, 2, 3, 4,
    ]);
    for (const a of r.rankings) {
      expect(a.days).toHaveLength(7);
      expect(
        a.days
          .map((d: { rank: number }) => d.rank)
          .sort((x: number, y: number) => x - y),
      ).toEqual([1, 2, 3, 4, 5, 6, 7]);
    }
    expect(r.weather).toHaveLength(7);
    expect(r.weather[0].swellHeightM).toBe(1.2);
    expect(r.weather[0].sunshineHours).toBe(11.1);
    expect(new Date(r.dataAsOf).toISOString()).toBe(r.dataAsOf);
  });

  it("inland city: surfing scores 0, ranks last, and says why", async () => {
    const t = buildTestApp({ coastal: false });
    const { data } = await gql(t, { city: "Vienna" });
    const surf = data.activityRankings.rankings.find(
      (a: { activity: string }) => a.activity === "SURFING",
    );
    expect(surf.weeklyScore).toBe(0);
    expect(surf.rank).toBe(4);
    expect(surf.days[0].reasons[0]).toMatch(/No ocean/);
  });

  it("errors carry stable codes, and bad input never reaches the upstream", async () => {
    const t = buildTestApp();
    expect((await gql(t, { city: "Nowhere" })).errors[0].extensions.code).toBe(
      "LOCATION_NOT_FOUND",
    );
    expect((await gql(t, { city: "x" })).errors[0].extensions.code).toBe(
      "BAD_USER_INPUT",
    );
    expect(
      (await gql(t, { city: "Lisbon", cc: "PRT" })).errors[0].extensions.code,
    ).toBe("BAD_USER_INPUT");
    expect(t.upstream.calls.geocode).toBe(1); // only the Nowhere lookup
    t.upstream.failForecast = true;
    expect((await gql(t, { city: "Lisbon" })).errors[0].extensions.code).toBe(
      "WEATHER_UNAVAILABLE",
    );
  });

  it("unexpected errors are masked, not leaked", async () => {
    const t = buildTestApp();
    t.rankActivities.execute = async () => {
      throw new Error("SELECT * FROM secrets failed");
    };
    const res = await gql(t, { city: "Lisbon" });
    expect(res.errors[0].message).not.toMatch(/secrets/);
    expect(res.errors[0].extensions.code).toBe("INTERNAL_SERVER_ERROR");
  });
});

it("the Activity enum in the schema is generated from ACTIVITIES (cannot drift)", () => {
  for (const a of ACTIVITIES) expect(typeDefs).toContain(a);
});
