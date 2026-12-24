import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavNode } from "../../../../schema/floorplan";
import type { Found } from "../options.ts";
import { trip, visitOrder } from "./tour.ts";

const INF = Infinity;
/** Cost of visiting `order` from 0 on d. */
const total = (d: number[][], order: number[], loop: boolean) =>
  [0, ...order, ...(loop ? [0] : [])].reduce((sum, p, k, a) => sum + (k ? d[a[k - 1]][p] : 0), 0);
/** Every order of the stops, cheapest cost: what Held-Karp must match. */
function brute(d: number[][], loop: boolean) {
  let min = INF;
  const go = (left: number[], order: number[]) => {
    if (!left.length) return void (min = Math.min(min, total(d, order, loop)));
    left.forEach((p, i) => go([...left.slice(0, i), ...left.slice(i + 1)], [...order, p]));
  };
  go(d.slice(1).map((_, i) => i + 1), []);
  return min;
}

test("visitOrder: as cheap as trying every order, one way and round trip, on costs that differ by direction", () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * 100;
  for (let n = 2; n <= 8; n++)
    for (const loop of [false, true]) {
      const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : rnd())));
      const order = visitOrder(d, loop)!;
      assert.deepEqual([...order].sort(), d.slice(1).map((_, i) => i + 1), "each stop once");
      assert.ok(Math.abs(total(d, order, loop) - brute(d, loop)) < 1e-9, `n=${n} loop=${loop}`);
    }
});

test("visitOrder: goes around a missing way, and null when a stop cannot be reached", () => {
  assert.deepEqual(visitOrder([[0, 1, INF], [INF, 0, 1], [INF, 1, 0]], false), [1, 2]);
  assert.equal(visitOrder([[0, 1, INF], [INF, 0, INF], [INF, INF, 0]], false), null);
  assert.equal(visitOrder([[0, 1], [INF, 0]], true), null); // no way back
});

const node = (id: string, x: number): NavNode => ({ id, floorId: "F1", point: [x, 0], kind: "corridor" });
/** Points on a line at x; a route between two is the straight walk. */
const line = (xs: number[]) => (i: number, j: number): Found => {
  const m = Math.abs(xs[i] - xs[j]);
  return { meters: m, outside: 0, stairs: 0, seconds: 0, locked: [], emergency: [], entries: [{ b: `B${j}`, meters: m, seconds: 0 }], closed: [], ground: [], areas: [], dark: 0, cost: m, nodes: [node(`p${i}`, xs[i]), node(`p${j}`, xs[j])] };
};

test("trip: each leg's ways into buildings counted from the trip's start", () => {
  assert.deepEqual(trip(line([0, 10, 30]), 3, true, false)!.entries, [{ b: "B1", meters: 10, seconds: 0 }, { b: "B2", meters: 30, seconds: 0 }]);
});

test("trip: the shortest order, the listed order, and back to the start; legs joined without doubling a stop", () => {
  const xs = [0, 30, 10, 20];
  const short = trip(line(xs), 4, false, false)!;
  assert.deepEqual(short.order, [2, 3, 1]);
  assert.equal(short.meters, 30);
  assert.deepEqual(short.nodes.map((n) => n.id), ["p0", "p2", "p3", "p1"]);
  assert.equal(short.legs.length, 3);
  assert.deepEqual(short.at.map((w) => w.meters), [10, 20, 30]);
  const listed = trip(line(xs), 4, true, false)!;
  assert.deepEqual(listed.order, [1, 2, 3]);
  assert.equal(listed.meters, 60);
  const loop = trip(line(xs), 4, false, true)!;
  assert.equal(loop.meters, 60);
  assert.equal(loop.nodes[loop.nodes.length - 1].id, "p0");
});

test("trip: null when a leg has no route", () => {
  assert.equal(trip((i, j) => (j === 2 ? null : line([0, 1, 2])(i, j)), 3, true, false), null);
  assert.equal(trip((i, j) => (j === 2 ? null : line([0, 1, 2])(i, j)), 3, false, false), null);
});
