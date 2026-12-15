import type { SyncStateRepository } from "../../ports/index.js";
import type { Source, SyncState } from "../../types/index.js";
import type { Db } from "./connection.js";

interface SyncRow {
  last_attempt_at: number | null;
  last_success_at: number | null;
  last_error: string | null;
  has_data: number;
}

export class SqliteSyncStateRepository implements SyncStateRepository {
  private readonly select;
  private readonly success;
  private readonly failure;

  constructor(db: Db) {
    this.select = db.prepare(
      `SELECT * FROM sync_state WHERE location_id = ? AND source = ?`,
    );
    this.success = db.prepare(`
      INSERT INTO sync_state (location_id,source,last_attempt_at,last_success_at,last_error,has_data)
      VALUES (@locationId,@source,@at,@at,NULL,@hasData)
      ON CONFLICT(location_id,source) DO UPDATE SET last_attempt_at=@at, last_success_at=@at, last_error=NULL, has_data=@hasData`);
    this.failure = db.prepare(`
      INSERT INTO sync_state (location_id,source,last_attempt_at,last_error) VALUES (@locationId,@source,@at,@error)
      ON CONFLICT(location_id,source) DO UPDATE SET last_attempt_at=@at, last_error=@error`);
  }

  async get(locationId: number, source: Source): Promise<SyncState | null> {
    const r = this.select.get(locationId, source) as SyncRow | undefined;
    return r
      ? {
          lastAttemptAt: r.last_attempt_at,
          lastSuccessAt: r.last_success_at,
          lastError: r.last_error,
          hasData: r.has_data === 1,
        }
      : null;
  }
  async recordSuccess(
    locationId: number,
    source: Source,
    at: number,
    hasData: boolean,
  ) {
    this.success.run({ locationId, source, at, hasData: hasData ? 1 : 0 });
  }
  async recordFailure(
    locationId: number,
    source: Source,
    at: number,
    error: string,
  ) {
    this.failure.run({ locationId, source, at, error });
  }
}
