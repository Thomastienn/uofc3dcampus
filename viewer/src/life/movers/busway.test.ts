import assert from "node:assert/strict";
import { test } from "node:test";
import { busways, newBus, routeOf } from "./busway.ts";
import { drive } from "./cars/drive.ts";
import { roadGraph } from "./cars/graph.ts";
import type { Road } from "./lines.ts";

const roads: Road[] = [{ hw: "tertiary", w: 8, pts: [-600, 0, 0, 0] }, { hw: "tertiary", w: 8, pts: [100, 0, 700, 0] }];
const east = [-600, 0, 0, 0, 100, 0, 700, 0], west = [700, 0, 100, 0, 0, 0, -600, 0];

test("what no road covers of a bus line becomes a road of its own, two-way where lines run both ways", () => {
  assert.deepEqual(busways([east], roads), [{ hw: "busway", w: 4.5, pts: [0, 0, 100, 0], oneway: 1 }]);
  assert.deepEqual(busways([east, west], roads), [{ hw: "busway", w: 7, pts: [0, 0, 100, 0] }]);
  assert.deepEqual(busways([roads[0].pts], roads), []);
});

test("a bus drives its line end to end, stands at its stop, and leaves at the end", () => {
  const g = roadGraph([...roads, ...busways([east], roads)]), r = routeOf(g, east, [650]);
  assert.equal(r.way.length, 3);
  assert.deepEqual(r.stops, [[], [50], []]);
  const b = newBus(g, r, 300, 13, 6, 3.5, 0.3);
  assert.ok(b.e === r.way[0] && Math.abs(b.s - 300) < 1e-6);
  let stood = 0;
  for (let t = 0; t < 240 && b.e >= 0; t += 0.05) {
    drive(g, [b], [], t, 0.05, 1);
    if (b.e >= 0 && b.v < 0.1 && Math.abs(b.x - 50) < 5) stood += 0.05;
  }
  assert.ok(stood > 8 && stood < 30, `${stood}`);
  assert.equal(b.e, -1);
  drive(g, [b], [], 240, 0.05, 1);
  assert.equal(b.e, -1); // and does not come back as a car
});
