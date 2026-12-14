/** Time as a dependency, so freshness logic is testable without sleeping. */
export interface Clock {
  now(): number; // epoch ms
}
