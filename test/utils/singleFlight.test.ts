import { expect, it } from "vitest";
import { SingleFlight } from "../../src/utils/singleFlight.js";

it("concurrent callers with the same key share one run; a later call runs again", async () => {
  const flights = new SingleFlight();
  let runs = 0;
  const work = async () => {
    runs++;
    await new Promise((r) => setTimeout(r, 5));
    return runs;
  };
  const [a, b, c] = await Promise.all([
    flights.run("k", work),
    flights.run("k", work),
    flights.run("other", work),
  ]);
  expect(runs).toBe(2); // 'k' once, 'other' once
  expect(a).toBe(b);
  expect(c).not.toBeUndefined();
  await flights.run("k", work);
  expect(runs).toBe(3);
});

it("a failure is shared with concurrent callers and does not poison the key", async () => {
  const flights = new SingleFlight();
  const boom = () => Promise.reject(new Error("boom"));
  const results = await Promise.allSettled([
    flights.run("k", boom),
    flights.run("k", boom),
  ]);
  expect(results.map((r) => r.status)).toEqual(["rejected", "rejected"]);
  await expect(flights.run("k", async () => "ok")).resolves.toBe("ok");
});
