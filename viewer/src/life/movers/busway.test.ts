import assert from "node:assert/strict";
import { test } from "node:test";
import { busways, newBus, routeOf, under } from "./busway.ts";
import { drive, newCar } from "./cars/drive.ts";
import { roadGraph, stopLines } from "./cars/graph.ts";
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

test("a bus stops for a stop just past a crossing in good time, with its front at the line at a red", () => {
  const g = roadGraph([{ hw: "primary", w: 12, pts: [-600, 0, 0, 0, 600, 0] }, { hw: "residential", w: 8, pts: [0, 0, 0, 600] }]), pts = [-600, 0, 0, 0, 600, 0];
  const b = newBus(g, routeOf(g, pts, [603]), 400, 13, 6, 3.4, 0);
  let worst = 0, at = NaN;
  for (let t = 0; t < 60; t += 0.05) {
    drive(g, [b], [], t, 0.05, 1);
    worst = Math.min(worst, b.acc);
    if (isNaN(at) && b.v < 0.1 && t > 5) at = b.x;
  }
  assert.ok(worst > -3 && Math.abs(at - 3) < 3.5, `${worst} ${at}`);
  const js = [[0, 0, 0, 12]], r = newBus(g, routeOf(g, pts, []), 500, 19, 6, 7, 0);
  stopLines(g, js);
  for (let t = 0; t < 28; t += 0.05) drive(g, [r], js, t, 0.05, 1);
  assert.ok(r.v < 0.1 && r.s + 19 / 2 < g.edges[r.e].stops[0].s + 0.5, `${r.s}`);
});

test("cars where a bus is put are found, those a length off are not", () => {
  const b = newCar({ e: 1, s: 50, len: 13 }), on = newCar({ e: 1, s: 57 });
  assert.deepEqual(under(b, [on, newCar({ e: 1, s: 62 }), newCar({ e: 2, s: 50 })]), [on]);
});
