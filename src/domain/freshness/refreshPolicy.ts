import type { RefreshVerdict, SyncState } from "../../types/index.js";

export interface RefreshPolicyInput {
  now: number;
  state: SyncState | null;
  /** How long a successful fetch stays fresh. */
  ttlMs: number;
  /** When the last result was "no data here", how long before we ask again. */
  emptyRecheckMs: number;
  /** After a failure, how long to leave the upstream alone. */
  retryCooldownMs: number;
  /** Floor between successful fetches. */
  minRefreshIntervalMs: number;
}

/**
 * should we go back to the upstream for this location + source?
 *  KEEP           - serve what we have.
 *  REFRESH        - fetch now.
 *  CHECK_COVERAGE - fresh by age; refresh only if the 7-day window has moved past what we hold
 *                   (e.g. local midnight). The caller does that DB check, only when this verdict asks for it.
 */
export function assessRefresh(i: RefreshPolicyInput): RefreshVerdict {
  const { now, state } = i;
  if (
    state?.lastError &&
    state.lastAttemptAt !== null &&
    now - state.lastAttemptAt < i.retryCooldownMs
  )
    return "KEEP";
  if (!state || state.lastSuccessAt === null) return "REFRESH";
  const age = now - state.lastSuccessAt;
  if (!state.hasData) return age > i.emptyRecheckMs ? "REFRESH" : "KEEP";
  if (age > i.ttlMs) return "REFRESH";
  if (age < i.minRefreshIntervalMs) return "KEEP";
  return "CHECK_COVERAGE";
}
