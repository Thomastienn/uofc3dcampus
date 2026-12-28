import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Point } from "../../../../schema/floorplan";
import { bakeOsmGround, project } from "./osmGround.ts";
import { kerb, outline, overlap, props, settler, SIZE, type Seg } from "./placing.ts";

const put = (items: Parameters<typeof props>[0], paths: Seg[] = []) => props(items, paths, project, settler([], paths));

test("kerb moves a stop off the road and turns it to face the road", () => {
  const road: [[number, number], [number, number], number] = [[0, 0], [100, 0], 4]; // eastbound, 8 m wide
  const north = kerb([50, -2], [road]); // in the lane, north side
  assert.deepEqual([north.x, north.z], [50, -5.5]);
  assert.ok(Math.abs(Math.cos(north.turn) - 1) < 1e-6); // local +z (front) -> +z, south, towards the road
  const onLine = kerb([50, 0], [road]);
  assert.deepEqual([onLine.x, onLine.z], [50, 5.5]); // right of travel heading east is south
  assert.deepEqual(kerb([50, -60], [road]), { x: 50, z: -60, turn: 0 }); // no road near
});

test("props keep a tagged direction, else step off the nearest path and face it; bollards stay put", () => {
  const at = [51.078, -114.13]; // world 0, 0
  const path: [[number, number], [number, number], number] = [[-50, 2], [50, 2], 1.25]; // east-west path, 2.5 m wide, 2 m south
  const p = put([
    { kind: "bench", at, dir: 90 }, // faces east
    { kind: "bench", at, dir: null },
    { kind: "bollard", at, dir: null },
    { kind: "lamp", at: [51.079, -114.13], dir: null }, // ~111 m north: no path within 15 m
  ], [path]);
  assert.deepEqual(Object.keys(p).sort(), ["bench", "bollard", "lamp"]);
  const [x0, z0, t0, x1, z1, t1] = p.bench;
  assert.deepEqual([x0 + 0, z0 + 0], [0, 0]);
  assert.ok(Math.abs(Math.sin(t0) - 1) < 0.01 && Math.abs(Math.cos(t0)) < 0.01); // local +z -> +x, east
  assert.deepEqual([x1 + 0, z1 + 0], [0, 0]); // 2 m from the centre line is past the 1.25 m edge + 0.6 m gap: stays
  assert.ok(Math.abs(Math.cos(t1) - 1) < 0.01); // faces +z, south, the path
  const onPath = put([{ kind: "bench", at, dir: null }], [[[-50, 0.5], [50, 0.5], 1.25]]).bench;
  assert.ok(Math.abs(onPath[1] - (0.5 - 1.85)) < 0.06); // off the path surface, onto its north edge
  assert.deepEqual(p.bollard.map((v) => v + 0), [0, 0, 0]);
  assert.equal(p.lamp[2], 0);
});

test("furniture a model draws is not drawn twice", () => {
  assert.deepEqual(put([{ kind: "bike_rack", at: [51.0773352, -114.1323016], dir: null }, { kind: "bike_repair", at: [51.07735, -114.1323308], dir: null }], []), {});
});

test("the MSC food-court tables are dropped and EEEL plaza bollards are steel, stood where mapped", () => {
  const p = put([
    { kind: "picnic_table", at: [51.078166, -114.1311025], dir: null },
    { kind: "bollard", at: [51.08072, -114.1299], dir: null },
    { kind: "bollard", at: [51.078, -114.13], dir: null },
  ], []);
  assert.deepEqual(Object.keys(p).sort(), ["bollard", "bollard_steel"]);
  const [x, z] = project([51.08072, -114.1299]);
  assert.deepEqual(p.bollard_steel, [Math.round(x * 10) / 10, Math.round(z * 10) / 10, 0]);
});

test("a lamp mapped on a walk moves beside it, but stays put on a walk hemmed in by a road", () => {
  const walk: Seg = [[-50, 0], [50, 0], 1.25];
  const [x, z] = settler([], [walk])([0, 0.5], 0, "lamp")!;
  assert.ok(Math.abs(z) > 1.5 && Math.hypot(x, z - 0.5) < 1.75, `${x} ${z}`);
  const road = (at: number): Seg => [[-50, at], [50, at], 3];
  assert.deepEqual(settler([road(4.3), road(-4.3)], [walk])([0, 0.5], 0, "lamp"), [0, 0.5]);
});

test("a pole on a road goes to its edge, onto the walk there when that is all there is", () => {
  const z = settler([[[-50, 0], [50, 0], 3]], [[[-50, 4], [50, 4], 1]])([0, 2.5], 0, "signal_mast")![1];
  assert.ok(z > 3.2 && z < 4, `${z}`);
});

test("a street light on a road goes back along its arm, though the other edge is nearer", () => {
  const [x, z] = settler([[[-50, 0], [50, 0], 1.5]], [])([0, 0.3], Math.PI, "road_lamp")!; // arm to the north (-z)
  assert.ok(Math.abs(x) < 1e-6 && z > 1.6, `${x} ${z}`);
  assert.ok(settler([[[-50, 0], [50, 0], 1.5]], [])([0, 0.3], 0, "road_lamp")![1] < -1.6);
});

test("a bus shelter clears the walk with its whole footprint", () => {
  const z = settler([], [[[-50, 0], [50, 0], 1.25]])([0, 1.5], 0, "bus_shelter")![1];
  assert.ok(z - 0.9 >= 1.25, `${z}`);
});

test("a rack in a wall moves out of the building; one deep inside is not drawn", () => {
  const home: Point[] = [[0, 0], [30, 0], [30, 30], [0, 30], [0, 0]], settle = settler([], [], [home]);
  const [x] = settle([1, 15], Math.PI / 2, "bike_rack")!;
  assert.ok(x + 0.4 <= 0, `${x}`);
  assert.equal(settle([15, 15], 0, "bike_rack"), null);
});

test("things mapped on one spot move as one, neighbours never onto each other", () => {
  const settle = settler([], [[[-50, 0], [50, 0], 1.25]]);
  const a = settle([0, 1], 0, "lamp")!, b = settle([0, 1], 2, "signal_mast")!, c = settle([0.1, 1], 0, "lounger")!;
  assert.deepEqual(a, b);
  assert.ok(Math.hypot(a[0] - c[0], a[1] - c[1]) >= 0.6);
});

test("a manhole stays in the walk it lies in; a waste bin clears it with its whole footprint", () => {
  const at = [51.078, -114.13], walk: Seg = [[-50, 0], [50, 0], 1.25]; // world 0, 0
  const p = put([{ kind: "manhole", at, dir: 0 }, { kind: "dumpster", at: [51.07799, -114.13], dir: 0 }], [walk]);
  assert.deepEqual(p.manhole.slice(0, 2).map((v) => v + 0), [0, 0]);
  assert.ok(Math.abs(p.dumpster[1]) - 0.85 >= 1.25, `${p.dumpster}`);
});

test("a dumpster clears the road with its whole footprint", () => {
  const road: Seg[] = [[[0, -50], [0, 50], 4]];
  const [x] = props([{ kind: "dumpster", at: [51.078, -114.13 + 3 / 69859.6], dir: 90 }], road, project, settler(road, [])).dumpster;
  assert.ok(x - 0.85 >= 4, `${x}`);
});

test("shelters of stops mapped side by side or on one spot stand apart", () => {
  const settle = settler([[[-50, -5], [50, -5], 3]], []), size = SIZE.bus_shelter;
  const at = [[0, 0], [2, 0.5], [0, 0]].map((p) => outline(settle(p as Point, 0, "bus_shelter")!, 0, size));
  assert.ok(!overlap(at[0], at[1]) && !overlap(at[0], at[2]) && !overlap(at[1], at[2]));
  assert.ok(overlap(at[0], outline([1, 0], 1, size)));
});

test("no two bus shelters of the map stand in each other, and each terminal stop has its own post", () => {
  const { marks: { stops } } = bakeOsmGround(JSON.parse(readFileSync(new URL("../../../../data/osm_ground.json", import.meta.url), "utf8")));
  const all = stops.filter((s) => s.shelter && !s.post).map((s) => ({ s, o: outline([s.x, s.z], s.turn, SIZE.bus_shelter) }));
  for (const [i, a] of all.entries()) for (const b of all.slice(0, i)) assert.ok(!overlap(a.o, b.o), `${a.s.name} ${a.s.ref} and ${b.s.name} ${b.s.ref}`);
  const posts = stops.filter((s) => s.post);
  assert.ok(posts.length > 5, `${posts.length} posts`); // 11 in 2026; a stop the transit agency drops takes its own along
  for (const [i, a] of posts.entries()) for (const b of posts.slice(0, i)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2, `${a.ref} and ${b.ref}`);
});
