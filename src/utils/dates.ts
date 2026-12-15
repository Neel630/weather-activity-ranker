/** Calendar date (YYYY-MM-DD) in a given IANA timezone. */
export function localDate(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
}

/** n consecutive calendar dates starting at startDate (pure date math, DST-safe). */
export function windowDates(startDate: string, n: number): string[] {
  const [y, m, d] = startDate.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10),
  );
}
