// SQLite schema. Timestamps are epoch ms; dates are the *location's* local calendar date (YYYY-MM-DD).
// A Postgres adapter would carry its own copy (BIGINT / DOUBLE PRECISION instead of INTEGER / REAL,
// no WITHOUT ROWID); the table and column names stay the same.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS locations (
  id                 INTEGER PRIMARY KEY,           -- Open-Meteo geocoding id
  name               TEXT NOT NULL,
  admin1             TEXT,
  country            TEXT,
  country_code       TEXT,
  latitude           REAL NOT NULL,
  longitude          REAL NOT NULL,
  elevation          REAL,
  timezone           TEXT NOT NULL,
  last_requested_at  INTEGER NOT NULL             
);

-- What the user typed -> resolved location, so repeat queries never hit the geocoder.
CREATE TABLE IF NOT EXISTS geocode_cache (
  query_key    TEXT PRIMARY KEY,                    -- lower(city)|COUNTRYCODE
  location_id  INTEGER NOT NULL REFERENCES locations(id),
  created_at   INTEGER NOT NULL
);

-- Weather *facts* only. Scores are derived at read time so retuning scoring needs no refetch.
CREATE TABLE IF NOT EXISTS forecast_daily (
  location_id      INTEGER NOT NULL REFERENCES locations(id),
  date             TEXT NOT NULL,
  weather_code     INTEGER,
  temp_max         REAL,  temp_min        REAL,     -- degC
  precip_sum       REAL,  precip_prob_max REAL,     -- mm, %
  snowfall_sum     REAL,  snow_depth_max  REAL,     -- cm, m
  wind_max         REAL,  gust_max        REAL,     -- km/h
  sunshine_s       REAL,  daylight_s      REAL,     -- seconds
  fetched_at       INTEGER NOT NULL,
  PRIMARY KEY (location_id, date)
);

CREATE TABLE IF NOT EXISTS marine_daily (
  location_id       INTEGER NOT NULL REFERENCES locations(id),
  date              TEXT NOT NULL,
  wave_height_max   REAL,  wave_period_max  REAL,   -- m, s (all waves)
  swell_height_max  REAL,  swell_period_max REAL,   -- m, s (swell only)
  fetched_at        INTEGER NOT NULL,
  PRIMARY KEY (location_id, date)
);

-- Per location + source: last attempt / success / error, and (marine) whether any ocean data exists.
CREATE TABLE IF NOT EXISTS sync_state (
  location_id      INTEGER NOT NULL REFERENCES locations(id),
  source           TEXT NOT NULL CHECK (source IN ('forecast','marine')),
  last_attempt_at  INTEGER,
  last_success_at  INTEGER,
  last_error       TEXT,
  has_data         INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (location_id, source)
);
CREATE INDEX IF NOT EXISTS idx_locations_last_requested ON locations(last_requested_at);
`;
