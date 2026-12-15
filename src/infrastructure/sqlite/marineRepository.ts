import type { MarineRepository } from "../../ports/index.js";
import type { MarineDay, StoredMarineDay } from "../../types/index.js";
import type { Db } from "./connection.js";

interface MarineRow {
  date: string;
  wave_height_max: number | null;
  wave_period_max: number | null;
  swell_height_max: number | null;
  swell_period_max: number | null;
  fetched_at: number;
}

const toMarine = (r: MarineRow): StoredMarineDay => ({
  date: r.date,
  waveHeightMax: r.wave_height_max,
  wavePeriodMax: r.wave_period_max,
  swellHeightMax: r.swell_height_max,
  swellPeriodMax: r.swell_period_max,
  fetchedAt: r.fetched_at,
});

export class SqliteMarineRepository implements MarineRepository {
  private readonly upsert;
  private readonly clear;
  private readonly prune;
  private readonly range;
  private readonly saveTx;

  constructor(db: Db) {
    this.upsert = db.prepare(`
      INSERT INTO marine_daily (location_id,date,wave_height_max,wave_period_max,swell_height_max,swell_period_max,fetched_at)
      VALUES (@locationId,@date,@waveHeightMax,@wavePeriodMax,@swellHeightMax,@swellPeriodMax,@fetchedAt)
      ON CONFLICT(location_id,date) DO UPDATE SET wave_height_max=excluded.wave_height_max,
        wave_period_max=excluded.wave_period_max, swell_height_max=excluded.swell_height_max,
        swell_period_max=excluded.swell_period_max, fetched_at=excluded.fetched_at`);
    this.clear = db.prepare(`DELETE FROM marine_daily WHERE location_id = ?`);
    this.prune = db.prepare(
      `DELETE FROM marine_daily WHERE location_id = ? AND date < ?`,
    );
    this.range = db.prepare(
      `SELECT * FROM marine_daily WHERE location_id = ? AND date BETWEEN ? AND ? ORDER BY date`,
    );
    this.saveTx = db.transaction(
      (
        locationId: number,
        rows: MarineDay[],
        fetchedAt: number,
        today: string,
      ) => {
        if (rows.length === 0) this.clear.run(locationId);
        for (const r of rows) this.upsert.run({ ...r, locationId, fetchedAt });
        this.prune.run(locationId, today);
      },
    );
  }

  async saveWindow(
    locationId: number,
    rows: MarineDay[],
    fetchedAt: number,
    today: string,
  ) {
    this.saveTx(locationId, rows, fetchedAt, today);
  }
  async findRange(locationId: number, from: string, to: string) {
    return (this.range.all(locationId, from, to) as MarineRow[]).map(toMarine);
  }
}
