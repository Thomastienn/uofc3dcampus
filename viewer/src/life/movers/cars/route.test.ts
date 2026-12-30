import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { drive, newCar, type Car } from "./drive.ts";
import { base, BUSY, roadGraph, stopLines } from "./graph.ts";
import { junctions } from "../../light/junctions.ts";
import { share } from "../path.ts";
import { plan, route } from "./route.ts";

const car = (e: number, s: number, dest: number, rank = 0.3) => newCar({ e, s, v: 8, rank, dx: 1, dz: 0, dest });
// three streets each way 100 m apart round the origin, out to the map's edge
const grid = () => {
  const at = [-100, 0, 100], cuts = (f: (a: number) => number[]) => [-1100, ...at, 1100].flatMap(f);
  return roadGraph([...at.map((z) => ({ hw: "tertiary", w: 12, pts: cuts((x) => [x, z]) })), ...at.map((x) => ({ hw: "tertiary", w: 12, pts: cuts((z) => [x, z]) }))]);
};
const find = (g: ReturnType<typeof grid>, x0: number, z0: number, x1: number, z1: number) =>
  g.edges.findIndex((e) => e.p.pts[0] === x0 && e.p.pts[1] === z0 && e.p.pts.at(-2) === x1 && e.p.pts.at(-1) === z1);

test("a car drives to its exit, and to a lot where it pulls over and parks", () => {
  // ten cars parked in a lot north of the street z = -100, between x 0 and 100
  const g = grid(), parked = Array.from({ length: 10 }, (_, i) => [40 + 3 * i, -130, 0]).flat();
  plan(g, parked);
  const into = find(g, -1100, -100, -100, -100), out = find(g, 100, 100, 1100, 100);
  const exit = g.dests.findIndex((d) => d.at[0].e === out), lot = g.dests.findIndex((d) => d.lot);
  assert.ok(exit >= 0 && lot >= 0 && g.dests[lot].at.length === 2);
  for (const dest of [exit, lot]) {
    const c = car(into, 800, dest);
    c.n = route(g, c, c.e, 0.5);
    let last = -1, pulled = false;
    for (let t = 0; t < 200 && c.e >= 0; t += 0.1) {
      (last = c.e), drive(g, [c], [], t, 0.1, 1);
      if (c.blink === 1 && g.dests[lot].at.some((a) => a.e === c.e)) pulled = true;
    }
    assert.equal(c.e, -1);
    if (dest === exit) assert.equal(last, out);
    else {
      const a = g.dests[lot].at.find((a) => a.e === last)!;
      assert.ok(a && Math.abs(c.s - a.s) < 1 && pulled, `${last} ${c.s}`);
    }
  }
});

test("cars bound for one place spread over near-equal routes, never turning round", () => {
  const g = grid();
  plan(g, []);
  const into = find(g, -1100, -100, -100, -100), out = find(g, 100, 100, 1100, 100), dest = g.dests.findIndex((d) => d.at[0].e === out);
  const routes = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const c = car(into, 0, dest, (i * 0.618034) % 1), seen = [into];
    for (let e = into; e !== out; ) {
      const k = route(g, { ...c, s: 0 }, e, Math.random());
      assert.ok(k >= 0 && k !== g.edges[e].rev);
      seen.push((e = k));
    }
    // a block is 100 m: only the shortest ways there, through 4 blocks
    assert.equal(seen.length, 6, seen.join());
    routes.add(seen.join());
  }
  assert.ok(routes.size >= 2, [...routes].join(" | "));
});

test("a driver signals right for a right turn, left for a left, none going straight on", () => {
  const g = grid(), e = find(g, -100, 0, 0, 0), len = g.edges[e].p.len;
  // heading east: south is to the right (x east, z south)
  for (const [to, blink] of [[find(g, 0, 0, 0, 100), 1], [find(g, 0, 0, 0, -100), -1], [find(g, 0, 0, 100, 0), 0]]) {
    const c = { ...car(e, len - 60, -1), n: to };
    drive(g, [c], [], 0, 0.05, 1);
    assert.equal(c.blink, 0);
    c.s = len - 20;
    drive(g, [c], [], 0, 0.05, 1);
    assert.equal(c.blink, blink);
  }
});

// CPU ms of the main thread: the runner runs test files in parallel, so wall time swings with load
const cpu = () => { const u = process.threadCpuUsage(); return (u.user + u.system) / 1000; };
const BIN = new URL("../../../../../data/bin/scenery.bin", import.meta.url).pathname;
test("the real map's trips are planned in good time", { skip: !existsSync(BIN) && "no data/bin/scenery.bin" }, () => {
  const buf = gunzipSync(readFileSync(BIN)), head = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString());
  const g = roadGraph(head.movers.roads), t0 = cpu();
  plan(g, head.cars);
  const ms = cpu() - t0, lots = g.dests.filter((d) => d.lot).length;
  console.log(`plan: ${g.edges.length} edges, ${g.dests.length - lots} exits, ${lots} lots in ${ms.toFixed(0)} ms`);
  assert.ok(lots > 5 && ms < 1000);
  // most entries reach most places (a few roads in at the south edge only reach each other)
  const wide = g.entries.filter((e) => g.dests.filter((d) => d.cost[e] < Infinity).length > g.dests.length / 2);
  assert.ok(wide.length > g.entries.length * 0.6, `${wide.length} of ${g.entries.length}`);
});

test("the real map's 1600 cars drive in a few ms a frame, all but never into each other in a lane", { skip: !existsSync(BIN) && "no data/bin/scenery.bin" }, () => {
  const buf = gunzipSync(readFileSync(BIN)), head = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString());
  const g = roadGraph(head.movers.roads), E = g.edges, xz: number[][] = [];
  plan(g, head.cars);
  for (const k of ["signal_mast", "ped_signal"]) for (let i = 0, a = head.props[k] ?? []; i < a.length; i += 3) xz.push([a[i], a[i + 1]]);
  const js = junctions(xz);
  stopLines(g, js, { stop: head.props.stop_sign ?? [], yield: head.props.yield_sign ?? [] });
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, cars: Car[] = [];
  const counts = share(E.map((e, i) => (g.cut.has(i) ? 0 : e.p.len * BUSY[base(e.hw)])), E.map((e) => Math.floor(e.p.len / 12)), 1600);
  E.forEach((e, i) => {
    for (let j = 0; j < counts[i]; j++) {
      const c = { ...car(i, ((j + 0.5) * e.p.len) / counts[i], -1, (j * 0.618034 + i * 0.37) % 1), v: 0, lane: j % 2 };
      cars.push({ ...c, n: route(g, c, i, rnd()) });
    }
  });
  const took = Array<number>(10).fill(0); // ms a frame in each stretch of 50
  let pairs = 0, touching = 0;
  for (let k = 0; k < 600; k++) {
    const t0 = cpu();
    drive(g, cars, js, k / 30, 1 / 30, 1, rnd);
    if (k >= 100) took[Math.floor((k - 100) / 50)] += (cpu() - t0) / 50;
    const by = new Map<number, Car[]>();
    if (k % 50 === 0) for (const c of cars) if (c.e >= 0) by.get(c.e * 4 + (c.lane % E[c.e].lanes.length))?.push(c) ?? by.set(c.e * 4 + (c.lane % E[c.e].lanes.length), [c]);
    for (const l of by.values()) (l.sort((a, b) => a.s - b.s), l.forEach((c, i) => i && (pairs++, Math.hypot(c.x - l[i - 1].x, c.z - l[i - 1].z) < 3.5 && touching++)));
  }
  const ms = Math.min(...took);
  console.log(`drive: ${cars.length} cars, ${ms.toFixed(2)} ms a frame, ${touching} of ${pairs} pairs touch`);
  assert.ok(touching < pairs * 0.01, `${touching} of ${pairs}`);
  // the quickest stretch: other work on the machine slows some of them, to 20 ms a frame even in CPU time, and slower code slows
  // them all. shortcut: a loose bound, 3 times the 4 ms seen, as a run with every stretch slowed is still possible
  assert.ok(ms < 12);
});
