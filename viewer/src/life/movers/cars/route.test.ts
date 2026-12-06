import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { drive, type Car } from "./drive.ts";
import { roadGraph } from "./graph.ts";
import { plan, route } from "./route.ts";

const car = (e: number, s: number, dest: number, rank = 0.3): Car => ({ e, n: -1, p: -1, s, v: 8, lane: 0, rank, wait: 0, ghost: 0, still: 0, x: 0, z: 0, dx: 1, dz: 0, pace: 1, pull: 1, dest, blink: 0, brake: 0 });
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

const BIN = new URL("../../../../../data/bin/osm.bin", import.meta.url).pathname;
test("the real map's trips are planned in good time", { skip: !existsSync(BIN) && "no data/bin/osm.bin" }, () => {
  const buf = gunzipSync(readFileSync(BIN)), head = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString());
  const g = roadGraph(head.movers.roads), t0 = performance.now();
  plan(g, head.cars);
  const ms = performance.now() - t0, lots = g.dests.filter((d) => d.lot).length;
  console.log(`plan: ${g.edges.length} edges, ${g.dests.length - lots} exits, ${lots} lots in ${ms.toFixed(0)} ms`);
  assert.ok(lots > 5 && ms < 1000);
  // most entries reach most places (a few roads in at the south edge only reach each other)
  const wide = g.entries.filter((e) => g.dests.filter((d) => d.cost[e] < Infinity).length > g.dests.length / 2);
  assert.ok(wide.length > g.entries.length * 0.6, `${wide.length} of ${g.entries.length}`);
});
