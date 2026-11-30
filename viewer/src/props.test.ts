import assert from "node:assert/strict";
import { test } from "node:test";
import type { BoxProp, Floor, PathCommand, Point } from "../../schema/floorplan";
import { floorProps, seating } from "./props.ts";

const sq = (x0: number, y0: number, x1: number, y1: number): PathCommand[] =>
  [["M", x0, y0], ["L", x1, y0], ["L", x1, y1], ["L", x0, y1], ["Z"]];
const path = (id: string, commands: PathCommand[]) => ({ id, kind: "path", commands });
const space = (id: string, kind: string, shape: string, poly: Point[]) =>
  ({ id, label: id, kind, shapeIds: [shape], polygon: poly, centroid: poly[0] });
// round pillar of diameter 0.6 at (5, 5), four curves
const circle: PathCommand[] = [["M", 5.3, 5], ["C", 5.3, 5.17, 5.17, 5.3, 5, 5.3], ["C", 4.83, 5.3, 4.7, 5.17, 4.7, 5],
  ["C", 4.7, 4.83, 4.83, 4.7, 5, 4.7], ["C", 5.17, 4.7, 5.3, 4.83, 5.3, 5], ["Z"]];
// 10 treads along x at 0.3 m, each drawn twice 0.04 apart, and two long rails along y
const treads = Array.from({ length: 10 }, (_, i) => [1 + 0.3 * i, 1.04 + 0.3 * i]).flat()
  .map((y, i) => path(`t${i}`, [["M", 30.2, y], ["L", 33.8, y]]));
const rails = [30.1, 33.9].map((x, i) => path(`rail${i}`, [["M", x, 0.5], ["L", x, 5.5]]));
// seating lines 1 m apart in rooms at x0, each drawn twice (the copy shorter, so both survive the line dedupe)
const rows = (room: string, x0: number, n: number) => Array.from({ length: n }, (_, i) => [
  path(`${room}${i}`, [["M", x0 + 0.5, 1 + i], ["L", x0 + 9.5, 1 + i]]), path(`${room}${i}b`, [["M", x0 + 0.8, 1 + i], ["L", x0 + 9.2, 1 + i]])]).flat();
const seats = [...rows("T", 40, 12), ...rows("TV", 60, 12), ...rows("U", 80, 6)];

const floor = {
  id: "B/F01",
  primitives: [
    path("c", [...sq(0, 0, 20, 10), ...sq(2, 2, 2.5, 2.5), ...circle, ...sq(7, 7, 7.1, 7.1), ...sq(8, 2, 9, 2.3), ...sq(10, 2, 14, 6)]),
    path("r", [...sq(-10, 0, 0, 10), ...sq(2, 2, 2.5, 2.5)]), // same square pillar seen from the next space: one pillar
    path("s", sq(30, 0, 34, 6)),
    ...treads, ...rails, ...seats,
    ...[40, 60, 80].map((x, i) => path(`room${i}`, sq(x, 0, x + 10, 14))),
    path("w", sq(20, 0, 24, 4)), path("w2", sq(4, 10, 8, 14)),
  ],
  spaces: [
    space("c", "corridor", "c", [[0, 0], [20, 0], [20, 10], [0, 10]]),
    space("r", "room", "r", [[-10, 0], [0, 0], [0, 10], [-10, 10]]),
    space("s", "stair", "s", [[30, 0], [34, 0], [34, 6], [30, 6]]),
    ...["T", "TV", "U"].map((id, i) => space(id, "room", `room${i}`, [[40 + 20 * i, 0], [50 + 20 * i, 0], [50 + 20 * i, 14], [40 + 20 * i, 14]])),
    space("w", "washroom", "w", [[20, 0], [24, 0], [24, 4], [20, 4]]), // no door in the graph, east of the corridor
    space("w2", "washroom", "w2", [[4, 10], [8, 10], [8, 14], [4, 14]]),
  ],
  features: [{ id: "f0", kind: "stair_lines", shapeIds: [...treads, ...rails, ...seats].map((p) => p.id) }],
} as unknown as Floor;
const graph = {
  nodes: [{ id: "x", floorId: "B/F01", point: [10, -1] as Point, kind: "exit" as const },
    { id: "x2", floorId: "B/F01", point: [10.6, -0.5] as Point, kind: "exit" as const }, // a second node at the same door
    { id: "h", floorId: "B/F01", point: [15, 3] as Point, kind: "corridor" as const },
    { id: "d", floorId: "B/F01", point: [5, 10] as Point, kind: "door" as const, rot: Math.PI }], // w2 -> corridor, facing -z
  edges: [{ from: "w2", to: "d", kind: "walk" as const, meters: 1, accessible: true }],
};
const props = floorProps(floor, { mpp: 1, origin: [0, 0] }, graph);
const of = (k: string) => props.filter((p) => p.kind === k) as BoxProp[];

test("pillars: small square-ish holes, round when curved, shared holes once; big corridor hole is a void", () => {
  const p = of("pillar").sort((a, b) => a.x - b.x);
  assert.deepEqual(p.map((q) => [q.x, q.z, q.round ?? false]), [[2.25, 2.25, false], [5, 5, true]]);
  assert.ok(Math.abs(p[0].w! - 0.5) < 0.01 && Math.abs(p[1].w! - 0.6) < 0.02);
  assert.equal(props.filter((q) => q.kind === "void").length, 1); // 4 x 4 m; 0.1 m and 1 x 0.3 m holes dropped
});

test("stair runs across its tread lines and counts treads once each", () => {
  const [s] = of("stair");
  assert.ok(Math.abs(Math.sin(s.rot)) < 1e-6); // local +z along world z, across treads drawn along x
  assert.deepEqual([s.x, s.z, s.w, s.d, s.treads], [32, 3, 4, 6, 10]);
});

test("entrance stands on the nearest edge facing out, once per door", () => {
  const [e, ...more] = of("entrance");
  assert.equal(more.length, 0);
  assert.deepEqual([e.x, e.z], [10, 0]);
  assert.ok(Math.abs(Math.abs(e.rot) - Math.PI) < 1e-3); // -z: out of the corridor at z = 0
});

test("curved seating rows rise away from their centre, radial aisle lines dropped", () => {
  const arc = (r: number, k: number): [Point, Point] => [[r * Math.cos(k * 0.3), r * Math.sin(k * 0.3)], [r * Math.cos(k * 0.3 + 0.3), r * Math.sin(k * 0.3 + 0.3)]];
  const segs = [5, 6, 7].flatMap((r) => [0, 1, 2, 3].map((k) => arc(r, k)));
  const rows = seating([...segs, [[5, 0.6], [7, 0.6]]], null);
  assert.equal(rows.length, 12);
  assert.deepEqual([...new Set(rows.map((p) => p.y))], [0, 0.15, 0.3]); // r = 5, 6, 7
  for (const p of rows) assert.ok((Math.sin(p.rot) * p.x + Math.cos(p.rot) * p.z) > 0); // +z points away from (0, 0)
});

test("seating: one prop per row, only in a room with at least 10 rows and not in a V (shaft or plant) space", () => {
  const s = of("seating");
  assert.equal(s.length, 12);
  assert.ok(s.every((p) => p.x > 40 && p.x < 50)); // not TV (a V space) nor U (6 rows)
  assert.equal(new Set(s.map((p) => p.y)).size, 12);
});

test("washroom sign: beside its corridor door facing the corridor, else on its edge nearest a corridor node", () => {
  const w = props.filter((p) => p.kind === "washroom") as BoxProp[];
  const by = (x: number) => w.find((p) => Math.abs(p.x - x) < 0.5)!;
  const d = by(4.2); // door at (5, 10) facing -z: 0.8 m along the wall, 0.03 m into the corridor
  assert.deepEqual([d.x, d.z, Math.abs(d.rot)], [4.2, 9.97, 3.142]);
  const e = by(20);
  assert.deepEqual([e.x, e.z, e.rot], [19.97, 2, -1.571]); // west edge, facing -x toward the corridor
});
