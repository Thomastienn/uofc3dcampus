import assert from "node:assert/strict";
import { test } from "node:test";
import { current } from "./live.ts";
import type { Transit } from "./read.ts";

const NOW = Date.UTC(2026, 11, 18, 4, 50, 12);
const read = (vehicles: number | null, trips: number | null) =>
  ({ feeds: { vehicles: vehicles && NOW / 1000 - vehicles, trips: trips && NOW / 1000 - trips, alerts: null }, trips: [], alerts: [] }) as unknown as Transit;

test("live only while the feed is fresh and the map's clock is now; else null, the simulated buses", () => {
  const fresh = read(40, 40);
  assert.equal(current(fresh, false, NOW, "?dev"), fresh);
  assert.equal(current(fresh, false, NOW, "?time=12:00"), null);
  assert.equal(current(fresh, true, NOW, "?date=07-01"), null); // at once, without waiting for an answer
  assert.equal(current(read(181, 40), false, NOW, ""), null);
  assert.ok(current(read(null, 40), false, NOW, "")); // the vehicle feed down: predictions alone
  assert.equal(current(null, false, NOW, ""), null);
});

test("undefined until the first answer, and again on coming back with a stale one", () => {
  assert.equal(current(null, true, NOW, ""), undefined);
  assert.equal(current(read(900, 900), true, NOW, ""), undefined);
});
