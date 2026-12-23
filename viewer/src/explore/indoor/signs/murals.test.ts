import assert from "node:assert/strict";
import { test } from "node:test";
import type { Face } from "../surfaces/faces.ts";
import { murals, outlooks, type Segment } from "./murals.ts";
import type { Ways } from "./ways.ts";

const space = { kind: "corridor", ring: [] } as unknown as Face["space"];
/** The end wall x = 10 of a corridor 3 m wide along x, in the pieces given, facing west. */
const end = (...pieces: [number, number][]): Face[] => pieces.map(([a, b]) => ({ x: 10, z: a, ux: 0, uz: 1, length: b - a, nx: -1, nz: 0, space, panes: [] }));
const segments = (all: Face[]): Segment[] => all.map((f) => [f.x, f.z, f.x + f.ux * f.length, f.z + f.uz * f.length]);
const look = { x: 5, z: 0, ux: 1, uz: 0, far: 10, weight: 9 };

test("the wall ahead is painted whole, over the joints of the plan's lines", () => {
  const all = end([-1.5, 0.4], [0.4, 1.5]), [spot] = murals([look], all, segments(all));
  assert.ok(Math.abs(spot.x - 10) < 1e-9 && Math.abs(spot.z) < 1e-9 && spot.w > 2.4 && spot.w < 3 && spot.nx === -1);
});

test("a door ahead, a window or too little wall leaves it bare, and beside a door it keeps clear of it", () => {
  const beside = end([-1.5, -0.5], [0.5, 4]), door: Segment = [10, -0.5, 10, 0.5];
  assert.deepEqual(murals([look], beside, [...segments(beside), door]), []);
  const [spot] = murals([{ ...look, z: 1.5 }], beside, [...segments(beside), door]);
  assert.ok(spot.z - spot.w / 2 > 0.7);
  const window = end([-1.5, 1.5]);
  window[0].panes.push({ from: 1, to: 2, deep: 0.3, full: false });
  assert.deepEqual(murals([look], window, segments(window)), []);
  assert.deepEqual(murals([look], end([-0.7, 0.7]), segments(end([-0.7, 0.7]))), []);
});

test("one wall gets one graphic, and none where something hangs", () => {
  const all = end([-1.5, 1.5]);
  assert.equal(murals([look, { ...look, x: 3 }], all, segments(all)).length, 1);
  assert.deepEqual(murals([look], all, segments(all), () => false), []);
});

test("one looks at the wall where the way ends or turns, not where it goes straight on", () => {
  const at = [[0, 0], [4, 0], [8, 0], [8, 6]], next = [[1], [0, 2], [1, 3], [2]];
  const ways = { spots: at.map((p) => ({ at: p, hall: true })), onward: (i: number) => next[i] } as unknown as Ways;
  const ahead = outlooks(ways).filter((l) => l.weight > 1).map((l) => [l.x, l.z, l.ux, l.uz]);
  assert.deepEqual(ahead, [[0, 0, -1, 0], [8, 0, 1, 0], [8, 0, 0, -1], [8, 6, 0, 1]]);
});
