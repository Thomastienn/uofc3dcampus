import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../../schema/floorplan";
import type { OsmGround } from "../osmGround.ts";
import { kerbLines, STONE, type Spot } from "./line.ts";
import { paved, splitter } from "./paved.ts";
import { keep, kerbMesh, type Mesh } from "./shape.ts";
import { standKey, stands } from "./stand.ts";

const LAT = 51.078, LON = -114.13, M = 111194.9, K = Math.cos((LAT * Math.PI) / 180);
const ll = ([x, z]: Point) => [LAT - z / M, LON + x / (M * K)];
type L = OsmGround["lines"][number];
const way = (kind: L["kind"], pts: Point[], more: Partial<L> = {}): L => ({ kind, highway: kind === "road" ? "residential" : "footway", line: pts.map(ll), width: kind === "road" ? 8 : 2, ...more });
/** Whether a point is on the asphalt: an odd number of its edges lie east. */
const on = (shape: ReturnType<typeof paved>) => ([x, y]: Point) => shape.flatMap((r) => r.map((a, i) => [a, r[(i + 1) % r.length]])).filter(([a, b]) => a.y > y !== b.y > y && x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)).length % 2 === 1;
/** Two roads that cross at the origin, 8 m wide. */
const cross = [way("road", [[-60, 0], [60, 0]]), way("road", [[0, -60], [0, 60]])];
const doc = (lines: L[], points: OsmGround["points"] = []) => ({ lines, points, areas: [], crossings: [], homes: [] });
const kerb = (d: ReturnType<typeof doc>) => kerbLines(d, paved(d));
const near = (runs: Spot[][], [x, z]: Point) => runs.flat().reduce((a, b) => (Math.hypot(b.p[0] - x, b.p[1] - z) < Math.hypot(a.p[0] - x, a.p[1] - z) ? b : a));

test("a junction's asphalt is one shape with rounded corners, no kerb across a road's mouth", () => {
  const d = doc(cross), is = on(paved(d));
  assert.ok(is([0, 0]) && is([30, 3.9]) && !is([30, 4.1]));
  assert.ok(is([4.8, 4.8]) && !is([7, 7]), "the corner is filled up to its curve");
  assert.ok(kerb(d).flat().every(({ p: [x, z] }) => Math.abs(x) > 3.9 || Math.abs(z) > 3.9));
});

test("the kerb is whole along a lawn, faces away from the asphalt, and comes down flush at a path's mouth", () => {
  const runs = kerb(doc([...cross, way("path", [[30, 0], [30, 40]])]));
  const a = near(runs, [20, 4]), b = near(runs, [30, 4]);
  assert.equal(a.full, 1);
  assert.ok(a.n[1] > 0.99);
  assert.equal(b.full, 0);
  assert.equal(near(runs, [30, -4]).full, 1); // the path ends in the road, so the far side has its kerb
});

test("the bank behind a kerb is paving where a square in two parts lies, whichever part is mapped first", () => {
  const sq = (x: number, z: number, x1: number, z1: number) => ([[x, z], [x1, z], [x1, z1], [x, z1], [x, z]] as Point[]).map(ll), small = sq(200, 200, 205, 205), big = sq(-60, 3, 60, 40);
  const at = (rings: number[][][]) => { const d = { ...doc([cross[0]]), areas: [{ kind: "plaza", rings }] as OsmGround["areas"] }; return near(kerbLines(d, paved(d)), [0, 4]).behind.color; };
  assert.equal(at([small, big]), at([big]));
  assert.notEqual(at([big]), at([small]));
});

test("a kerb the map calls raised stands before the path", () => {
  const at = ll([30, 4]);
  assert.equal(near(kerb(doc([...cross, way("path", [[30, 0], [30, 40]])], [{ at, tags: { barrier: "kerb", kerb: "raised" } }])), [30, 4]).full, 1);
});

test("a sidewalk drawn over the road's edge moves the kerb to its own edge", () => {
  const is = on(paved(doc([...cross, way("path", [[10, 4], [55, 4]])])));
  assert.ok(is([30, 2.9]) && !is([30, 3.2]));
});

test("no kerb on a bridge or across the rails", () => {
  assert.equal(kerb(doc([way("road", [[-60, 0], [60, 0]], { tags: { bridge: "yes" } })])).length, 0);
  const runs = kerb(doc([...cross, way("rail", [[30, -20], [30, 20]], { highway: null, width: undefined })]));
  assert.ok(Math.abs(near(runs, [30, 4]).p[0] - 30) > 1.5);
});

test("a path is cut at the asphalt's edge, its end over the asphalt lapping under the rest, or the two could part when they are rounded", () => {
  const { off, over } = splitter(paved(doc(cross)))([[29, 0], [31, 0], [31, 10], [29, 10]]);
  assert.ok(off.flat().every(([, z]) => z > 3.99) && over.flat().every(([, z]) => z < 4.11));
  assert.ok(over.flat().some(([, z]) => z > 4.09));
});

test("sections on a straight line are dropped, a bend is kept", () => {
  const rows = [0, 1, 2, 3, 4].map((x) => [x, x > 2 ? 0.1 : 0, 0]);
  assert.deepEqual(keep(rows, 0.01), [0, 2, 3, 4]);
});

test("the stone stands 12 cm over the road, on the ground's height, and its bank goes down to the lawn", () => {
  const stone: Mesh = { pos: [], col: [] }, bank: Mesh = { pos: [], col: [] };
  kerbMesh(kerb(doc(cross)), () => 5, () => 0.5, () => stone, () => bank);
  const ys = (m: Mesh) => m.pos.filter((_, i) => i % 3 === 1);
  assert.ok(Math.abs(Math.max(...ys(stone)) - 5.03) < 1e-6);
  assert.ok(Math.min(...ys(bank)) < 4.76 && Math.abs(Math.max(...ys(bank)) - 5.03) < 1e-6, "no step between the stone and the bank");
  assert.ok(STONE < 0.2 && stone.pos.length === stone.col.length);
});

test("a thing on the bank stands as high as it, one on the lawn or the road is left alone", () => {
  const stone: Mesh = { pos: [], col: [] }, bank: Mesh = { pos: [], col: [] };
  kerbMesh(kerb(doc(cross)), () => 5, () => 0.5, () => stone, () => bank);
  const up = stands([{ x: 20.3, z: 4.4 }, { x: 20.3, z: 4.08 }, { x: 20.3, z: 9 }, { x: 20.3, z: 1 }], [stone], [bank], () => 5);
  assert.deepEqual(Object.keys(up), [standKey(20.3, 4.4), standKey(20.3, 4.08)]);
  assert.ok(up[standKey(20.3, 4.4)] > -0.12 && up[standKey(20.3, 4.4)] < 0.03, "on the slope behind the stone, by its low side");
});

test("a lot's hole is no asphalt in whatever order its rings come, and bike parking is none at all", () => {
  const sq = (r: number) => ([[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]] as Point[]).map(ll), lot = (rings: number[][][], tags = {}) => on(paved({ ...doc([]), areas: [{ kind: "parking", rings, tags }] }));
  for (const rings of [[sq(20), sq(5)], [sq(5), sq(20)]]) { const is = lot(rings); assert.deepEqual([is([12, 1]), is([1, 0.5])], [true, false]); }
  assert.equal(lot([sq(20)], { amenity: "bicycle_parking" })([12, 1]), false);
});
