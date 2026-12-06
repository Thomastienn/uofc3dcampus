import assert from "node:assert/strict";
import { test } from "node:test";
import { drive, type Car } from "./drive.ts";
import { driver } from "./driver.ts";
import { roadGraph, stopLines, type Signs } from "./graph.ts";

const car = (e: number, s: number, rank = 0): Car => ({ e, n: -1, p: -1, s, v: 8, lane: 0, rank, wait: 0, ghost: 0, still: 0, x: 0, z: 0, dx: 0, dz: 1, dest: -1, blink: 0, brake: 0, acc: 0, lag: 0, hold: 0, go: -1, halt: -1 });
// a main road west-east and a side street north-south crossing at the origin (x east, z south), out to the map's edge
const cross = (ns = "residential") => roadGraph([{ hw: "tertiary", w: 12, pts: [-1100, 0, 0, 0, 1100, 0] }, { hw: ns, w: 8, pts: [0, -1100, 0, 0, 0, 1100] }]);
const edge = (g: ReturnType<typeof cross>, x0: number, z0: number, x1: number, z1: number) =>
  g.edges.findIndex((e) => e.p.pts[0] === x0 && e.p.pts[1] === z0 && e.p.pts.at(-2) === x1 && e.p.pts.at(-1) === z1);
// stop signs facing the cars southbound (N) and eastbound (W) into the origin, by the kerb on their right
const SOUTH = [-4, -8, Math.PI], EAST = [-8, 4, -Math.PI / 2];
const run = (g: ReturnType<typeof cross>, cars: Car[], js: number[][], t0: number, t1: number, each: (t: number) => void) => {
  for (let t = t0; t < t1; t += 0.05) (drive(g, cars, js, t, 0.05, 1), each(t));
};
// min: m between centres, less for two side by side in their own lanes
const apart = (a: Car, b: Car, t: number, min = 4) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > min, `t ${t.toFixed(2)}: ${a.x.toFixed(1)},${a.z.toFixed(1)} ${b.x.toFixed(1)},${b.z.toFixed(1)}`);

test("a car at a stop sign stops dead, stands a moment, then goes on", () => {
  const g = cross();
  stopLines(g, [], { stop: SOUTH, yield: [] });
  const N = edge(g, 0, -1100, 0, 0), S = edge(g, 0, 0, 0, 1100), len = g.edges[N].p.len;
  assert.deepEqual(g.edges[N].stops.map((s) => s.kind), ["stop"]);
  const c = { ...car(N, len - 80), v: 10, n: S };
  let stood = -1, left = -1;
  run(g, [c], [], 0, 30, (t) => {
    if (c.e === N && c.v < 0.3 && stood < 0) stood = t;
    if (stood >= 0 && left < 0 && c.v > 0.3) left = t;
  });
  assert.ok(stood > 0 && left - stood >= c.d!.pause, `stood ${stood} left ${left} pause ${c.d!.pause}`);
  assert.ok(c.e === S && c.z > 10);
});

test("a car at a stop sign or a side street's end waits for the crossing car on the main road", () => {
  for (const signs of [{ stop: SOUTH, yield: [] }, undefined] as (Signs | undefined)[]) {
    const g = cross();
    stopLines(g, [], signs);
    const N = edge(g, 0, -1100, 0, 0), S = edge(g, 0, 0, 0, 1100), W = edge(g, -1100, 0, 0, 0), E = edge(g, 0, 0, 1100, 0);
    assert.deepEqual(g.edges[N].stops.map((s) => s.kind), [signs ? "stop" : "minor"]);
    assert.equal(g.edges[W].stops.length, 0);
    const c = { ...car(N, g.edges[N].p.len - 30), v: 6, n: S, d: { ...driver(0.5), gap: 4 } };
    const b = { ...car(W, g.edges[W].p.len - 50, 0.5), v: 12, n: E, d: { ...driver(0.5), v0: 1 } };
    let passed = -1;
    run(g, [c, b], [], 0, 25, (t) => {
      apart(c, b, t);
      if (b.e === E && passed < 0) passed = t;
      if (passed < 0) assert.ok(c.e === N && c.z < -3, `t ${t.toFixed(2)}: ${c.z}`);
    });
    assert.ok(passed > 0 && c.e === S, `${passed} ${c.e}`);
  }
});

test("an all-way stop: the car that stopped first goes first", () => {
  for (const first of [0, 1]) {
    const g = cross("tertiary");
    stopLines(g, [], { stop: [...SOUTH, ...EAST], yield: [] });
    const N = edge(g, 0, -1100, 0, 0), S = edge(g, 0, 0, 0, 1100), W = edge(g, -1100, 0, 0, 0), E = edge(g, 0, 0, 1100, 0);
    // the first one there starts 20 m nearer
    const n = { ...car(N, g.edges[N].p.len - (first ? 50 : 30)), n: S }, w = { ...car(W, g.edges[W].p.len - (first ? 30 : 50), 0.5), n: E };
    const through = [-1, -1];
    run(g, [n, w], [], 0, 30, (t) => {
      apart(n, w, t);
      if (n.e === S && through[0] < 0) through[0] = t;
      if (w.e === E && through[1] < 0) through[1] = t;
    });
    assert.ok(through[0] > 0 && through[1] > 0, `${through}`);
    assert.ok(first ? through[1] < through[0] : through[0] < through[1], `first ${first}: ${through}`);
  }
});

// a signal at the origin: north-south green from t 0 to 24, then amber, then red from 28 to 60
const signal = () => {
  const g = cross("tertiary"), js = [[0, 0, 0, 12]];
  stopLines(g, js);
  return { g, js, N: edge(g, 0, -1100, 0, 0), up: edge(g, 0, 1100, 0, 0), S: edge(g, 0, 0, 0, 1100), E: edge(g, 0, 0, 1100, 0), Wo: edge(g, 0, 0, -1100, 0), Ni: edge(g, 0, 0, 0, -1100), Ew: edge(g, 1100, 0, 0, 0) };
};

test("a left on green waits in the junction for the oncoming car, then turns", () => {
  const { g, js, N, up, E, Ni } = signal(), len = g.edges[N].p.len, line = g.edges[N].stops[0].s;
  const c = { ...car(N, len - 20), v: 5, n: E, d: { ...driver(0.5), gap: 4 } }, o = { ...car(up, g.edges[up].p.len - 45, 0.5), v: 12, n: Ni, d: { ...driver(0.5), v0: 1 } };
  let passed = -1, inBox = false;
  run(g, [c, o], js, 0, 15, (t) => {
    apart(c, o, t, 3);
    if (o.e === Ni && passed < 0) passed = t;
    if (passed < 0) assert.ok(c.e === N, `t ${t.toFixed(2)}: turned before the oncoming car passed`);
    if (passed < 0 && c.e === N && c.s > line) inBox = true;
  });
  assert.ok(passed > 0 && inBox && c.e === E, `${passed} ${inBox} ${c.e}`);
});

test("a right on red: a stop at the line, then on once the cross traffic from the left has gone by", () => {
  const { g, js, N, Wo, Ew } = signal(), len = g.edges[N].p.len;
  const c = { ...car(N, len - 40), v: 6, n: Wo, d: { ...driver(0.5), gap: 4 } };
  // westbound on its green, from the right turner's left, into the road it turns onto
  const w = { ...car(Ew, g.edges[Ew].p.len - 110, 0.5), v: 12, n: Wo, d: { ...driver(0.5), v0: 1 } };
  let stood = -1, passed = -1, turned = -1;
  run(g, [c, w], js, 30, 58, (t) => {
    apart(c, w, t);
    if (c.e === N && c.v < 0.3 && stood < 0) stood = t;
    if (w.e === Wo && passed < 0) passed = t;
    if (c.e === Wo && turned < 0) turned = t;
  });
  assert.ok(stood > 0 && passed > stood && turned > passed && turned < 58, `stood ${stood} passed ${passed} turned ${turned}`);
});

test("on green a car waits short of the junction when the road out is backed up, not in it", () => {
  // a second signal 30 m south, red north-south till t 12, holds a queue just past the junction
  const g = cross("tertiary"), js = [[0, 0, 0, 12], [0, 30, 48, 9]];
  stopLines(g, js);
  const N = edge(g, 0, -1100, 0, 0), S = edge(g, 0, 0, 0, 1100), len = g.edges[N].p.len;
  const q = [14, 7].map((s, k) => ({ ...car(S, s, 0.2 + k / 10), v: 0 })), c = { ...car(N, len - 70, 0.5), v: 10, n: S }, cars = [...q, c];
  run(g, cars, js, 0, 12, (t) => assert.ok(c.z < -8, `t ${t.toFixed(2)}: in the junction at ${c.z.toFixed(1)}`));
  assert.ok(c.v < 0.3);
  run(g, cars, js, 12, 24, () => {});
  assert.ok(c.e === S && c.z > 10, `${c.e} ${c.z}`);
});
