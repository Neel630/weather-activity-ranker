import { describe, expect, it } from "vitest";
import {
  createOpenMeteoProviders,
  normalizeForecast,
  normalizeMarine,
} from "../../src/infrastructure/openMeteo/index.js";
import { haversineKm } from "../../src/utils/geo.js";

const ok = (body: unknown) =>
  ({
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => "",
  }) as Response;
const fail = (status: number, text = "x") =>
  ({
    ok: false,
    status,
    json: async () => ({}),
    text: async () => text,
  }) as Response;
const where = { latitude: 38.7, longitude: -9.14, timezone: "UTC" };

describe("normalizeForecast", () => {
  it("maps daily fields and reduces hourly snow depth to the daily max", () => {
    const rows = normalizeForecast({
      daily: {
        time: ["2026-12-12", "2026-12-13"],
        weather_code: [71, 3],
        temperature_2m_max: [-4, 1],
        temperature_2m_min: [-9, -3],
        precipitation_sum: [3.2, 0],
        precipitation_probability_max: [80, null],
        snowfall_sum: [4, 0],
        wind_speed_10m_max: [18, 9],
        wind_gusts_10m_max: [35, 20],
        sunshine_duration: [1000, 20000],
        daylight_duration: [30000, 30000],
      },
      hourly: {
        time: ["2026-12-12T00:00", "2026-12-12T01:00", "2026-12-13T00:00"],
        snow_depth: [0.41, 0.44, null],
      },
    });
    expect(rows).toHaveLength(2);
    expect(rows[0]!.snowDepthMax).toBe(0.44);
    expect(rows[1]!.snowDepthMax).toBeNull();
    expect(rows[1]!.precipProbMax).toBeNull();
    expect(rows[0]!.gustMax).toBe(35);
    expect(() => normalizeForecast({})).toThrow(/Malformed/);
  });
});

describe("normalizeMarine", () => {
  const daily = {
    time: ["2026-12-12"],
    wave_height_max: [1.8],
    wave_period_max: [9],
    swell_wave_height_max: [1.5],
    swell_wave_period_max: [11],
  };
  it("accepts a nearby ocean cell", () => {
    expect(
      normalizeMarine({ daily, latitude: 38.6, longitude: -9.3 }, where, 30)
        .available,
    ).toBe(true);
  });
  it("treats a far-away ocean cell as not coastal", () => {
    expect(
      normalizeMarine({ daily, latitude: 38.6, longitude: -12 }, where, 30)
        .available,
    ).toBe(false); // ~250 km
  });
  it("treats all-null wave data as not coastal", () => {
    const empty = {
      time: ["2026-12-12"],
      wave_height_max: [null],
      wave_period_max: [null],
      swell_wave_height_max: [null],
      swell_wave_period_max: [null],
    };
    expect(normalizeMarine({ daily: empty }, where, 30).available).toBe(false);
  });
});

it("haversine sanity check", () => {
  expect(haversineKm(0, 0, 0, 1)).toBeCloseTo(111.2, 0);
});

describe("providers over the HTTP client", () => {
  it("retries 5xx / network errors with backoff but not other 4xx", async () => {
    let n = 0;
    const flaky = createOpenMeteoProviders({
      backoffMs: 1,
      fetchImpl: async () =>
        ++n < 3
          ? fail(503)
          : ok({
              results: [
                {
                  id: 1,
                  name: "X",
                  latitude: 1,
                  longitude: 2,
                  timezone: "UTC",
                },
              ],
            }),
    });
    expect((await flaky.geocoder.geocode("X"))?.id).toBe(1);
    expect(n).toBe(3);

    let m = 0;
    const bad = createOpenMeteoProviders({
      backoffMs: 1,
      fetchImpl: async () => {
        m++;
        return fail(400, "bad");
      },
    });
    await expect(bad.forecast.fetchForecast(where, 7)).rejects.toThrow(
      /HTTP 400/,
    );
    expect(m).toBe(1);

    let k = 0;
    const down = createOpenMeteoProviders({
      retries: 2,
      backoffMs: 1,
      fetchImpl: async () => {
        k++;
        throw new Error("ECONNRESET");
      },
    });
    await expect(down.geocoder.geocode("X")).rejects.toThrow(/ECONNRESET/);
    expect(k).toBe(3);
  });

  it("geocode sends countryCode and returns null for no results", async () => {
    let url = "";
    const p = createOpenMeteoProviders({
      fetchImpl: async (u) => {
        url = String(u);
        return ok({});
      },
    });
    expect(await p.geocoder.geocode("Nowhere", "GB")).toBeNull();
    expect(url).toMatch(/countryCode=GB/);
    expect(url).toMatch(/count=1/);
  });

  it("forecast request asks for the units and variables the domain expects", async () => {
    let url = "";
    const p = createOpenMeteoProviders({
      fetchImpl: async (u) => {
        url = String(u);
        return ok({
          daily: { time: ["2026-12-12"] },
          hourly: { time: [], snow_depth: [] },
        });
      },
    });
    await p.forecast.fetchForecast(where, 7);
    for (const expected of [
      "forecast_days=7",
      "wind_speed_unit=kmh",
      "hourly=snow_depth",
      "sunshine_duration",
      "timezone=UTC",
    ]) {
      expect(url).toContain(expected);
    }
  });

  it('marine HTTP 400 means "no ocean here" (not an error); other failures still throw', async () => {
    const m = createOpenMeteoProviders({
      backoffMs: 1,
      fetchImpl: async () => fail(400, "No data available"),
    });
    expect((await m.marine.fetchMarine(where, 7)).available).toBe(false);
    const boom = createOpenMeteoProviders({
      retries: 0,
      fetchImpl: async () => fail(500),
    });
    await expect(boom.marine.fetchMarine(where, 7)).rejects.toThrow();
  });
});
