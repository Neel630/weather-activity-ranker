import type { ForecastRepository } from "../../ports/index.js";
import type { ForecastDay, StoredForecastDay } from "../../types/index.js";
import type { Db } from "./connection.js";

interface ForecastRow {
  date: string;
  weather_code: number | null;
  temp_max: number | null;
  temp_min: number | null;
  precip_sum: number | null;
  precip_prob_max: number | null;
  snowfall_sum: number | null;
  snow_depth_max: number | null;
  wind_max: number | null;
  gust_max: number | null;
  sunshine_s: number | null;
  daylight_s: number | null;
  fetched_at: number;
}

const toForecast = (r: ForecastRow): StoredForecastDay => ({
  date: r.date,
  weatherCode: r.weather_code,
  tempMax: r.temp_max,
  tempMin: r.temp_min,
  precipSum: r.precip_sum,
  precipProbMax: r.precip_prob_max,
  snowfallSum: r.snowfall_sum,
  snowDepthMax: r.snow_depth_max,
  windMax: r.wind_max,
  gustMax: r.gust_max,
  sunshineS: r.sunshine_s,
  daylightS: r.daylight_s,
  fetchedAt: r.fetched_at,
});

export class SqliteForecastRepository implements ForecastRepository {
  private readonly upsert;
  private readonly prune;
  private readonly range;
  private readonly saveTx;

  constructor(db: Db) {
    this.upsert = db.prepare(`
      INSERT INTO forecast_daily
        (location_id,date,weather_code,temp_max,temp_min,precip_sum,precip_prob_max,snowfall_sum,snow_depth_max,
         wind_max,gust_max,sunshine_s,daylight_s,fetched_at)
      VALUES (@locationId,@date,@weatherCode,@tempMax,@tempMin,@precipSum,@precipProbMax,@snowfallSum,@snowDepthMax,
         @windMax,@gustMax,@sunshineS,@daylightS,@fetchedAt)
      ON CONFLICT(location_id,date) DO UPDATE SET weather_code=excluded.weather_code, temp_max=excluded.temp_max,
        temp_min=excluded.temp_min, precip_sum=excluded.precip_sum, precip_prob_max=excluded.precip_prob_max,
        snowfall_sum=excluded.snowfall_sum, snow_depth_max=excluded.snow_depth_max, wind_max=excluded.wind_max,
        gust_max=excluded.gust_max, sunshine_s=excluded.sunshine_s, daylight_s=excluded.daylight_s,
        fetched_at=excluded.fetched_at`);
    this.prune = db.prepare(
      `DELETE FROM forecast_daily WHERE location_id = ? AND date < ?`,
    );
    this.range = db.prepare(
      `SELECT * FROM forecast_daily WHERE location_id = ? AND date BETWEEN ? AND ? ORDER BY date`,
    );
    this.saveTx = db.transaction(
      (
        locationId: number,
        rows: ForecastDay[],
        fetchedAt: number,
        today: string,
      ) => {
        for (const r of rows) this.upsert.run({ ...r, locationId, fetchedAt });
        this.prune.run(locationId, today);
      },
    );
  }

  async saveWindow(
    locationId: number,
    rows: ForecastDay[],
    fetchedAt: number,
    today: string,
  ) {
    this.saveTx(locationId, rows, fetchedAt, today);
  }
  async findRange(locationId: number, from: string, to: string) {
    return (this.range.all(locationId, from, to) as ForecastRow[]).map(
      toForecast,
    );
  }
}
