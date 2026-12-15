/** The independent upstream data feeds we keep per location. */
export type Source = "forecast" | "marine";

export interface SyncState {
  lastAttemptAt: number | null;
  lastSuccessAt: number | null;
  lastError: string | null;
  /** false = we asked and the source has nothing for this location (e.g. marine, inland). */
  hasData: boolean;
}

/** What the freshness policy decides for one location + source. */
export type RefreshVerdict = "REFRESH" | "KEEP" | "CHECK_COVERAGE";
