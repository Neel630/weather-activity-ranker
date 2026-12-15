import type { LocationRepository } from "../../ports/index.js";
import type { GeoPlace, Location } from "../../types/index.js";
import type { Db } from "./connection.js";

interface LocationRow {
  id: number;
  name: string;
  admin1: string | null;
  country: string | null;
  country_code: string | null;
  latitude: number;
  longitude: number;
  elevation: number | null;
  timezone: string;
  last_requested_at: number;
}

const toLocation = (r: LocationRow): Location => ({
  id: r.id,
  name: r.name,
  admin1: r.admin1,
  country: r.country,
  countryCode: r.country_code,
  latitude: r.latitude,
  longitude: r.longitude,
  elevation: r.elevation,
  timezone: r.timezone,
  lastRequestedAt: r.last_requested_at,
});

/** better-sqlite3 is synchronous; methods are `async` only to satisfy the port (so `pg` is a drop-in). */
export class SqliteLocationRepository implements LocationRepository {
  private readonly byQueryKey;
  private readonly byId;
  private readonly upsertLocation;
  private readonly upsertQuery;
  private readonly touchStmt;
  private readonly requestedSince;
  private readonly saveTx;

  constructor(db: Db) {
    this.byQueryKey = db.prepare(
      `SELECT l.* FROM geocode_cache g JOIN locations l ON l.id = g.location_id WHERE g.query_key = ?`,
    );
    this.byId = db.prepare(`SELECT * FROM locations WHERE id = ?`);
    this.upsertLocation = db.prepare(`
      INSERT INTO locations (id,name,admin1,country,country_code,latitude,longitude,elevation,timezone,last_requested_at)
      VALUES (@id,@name,@admin1,@country,@countryCode,@latitude,@longitude,@elevation,@timezone,@now)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name, admin1=excluded.admin1, country=excluded.country,
        country_code=excluded.country_code, latitude=excluded.latitude, longitude=excluded.longitude,
        elevation=excluded.elevation, timezone=excluded.timezone, last_requested_at=excluded.last_requested_at`);
    this.upsertQuery = db.prepare(
      `INSERT INTO geocode_cache (query_key, location_id, created_at) VALUES (?,?,?)
       ON CONFLICT(query_key) DO UPDATE SET location_id=excluded.location_id, created_at=excluded.created_at`,
    );
    this.touchStmt = db.prepare(
      `UPDATE locations SET last_requested_at = ? WHERE id = ?`,
    );
    this.requestedSince = db.prepare(
      `SELECT * FROM locations WHERE last_requested_at >= ? ORDER BY last_requested_at DESC`,
    );
    this.saveTx = db.transaction(
      (place: GeoPlace, key: string, now: number) => {
        this.upsertLocation.run({ ...place, now });
        this.upsertQuery.run(key, place.id, now);
      },
    );
  }

  async findByQueryKey(queryKey: string) {
    const r = this.byQueryKey.get(queryKey) as LocationRow | undefined;
    return r ? toLocation(r) : null;
  }
  async findById(id: number) {
    const r = this.byId.get(id) as LocationRow | undefined;
    return r ? toLocation(r) : null;
  }
  async save(place: GeoPlace, queryKey: string, now: number) {
    this.saveTx(place, queryKey, now);
  }
  async touch(id: number, now: number) {
    this.touchStmt.run(now, id);
  }
  async findRequestedSince(since: number) {
    return (this.requestedSince.all(since) as LocationRow[]).map(toLocation);
  }
}
