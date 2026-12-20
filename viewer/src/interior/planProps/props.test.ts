import assert from "node:assert/strict";
import { test } from "node:test";
import type { BoxProp, Floor, PathCommand, Point } from "../../../../schema/floorplan";
import { inside } from "../../geometry.ts";
import { floorProps } from "./props.ts";
import { seating } from "./seating.ts";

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
// a switchback: two flights of 8 treads side by side, each half the width
const flights = [30.1, 31.6].flatMap((x, f) => Array.from({ length: 8 }, (_, i) => path(`sb${f}-${i}`, [["M", x, 11 + 0.3 * i], ["L", x + 1.3, 11 + 0.3 * i]])));
const rails = [30.1, 33.9].map((x, i) => path(`rail${i}`, [["M", x, 0.5], ["L", x, 5.5]]));
// seating lines 1 m apart in rooms at x0, each drawn twice (the copy shorter, so both survive the line dedupe)
const rows = (room: string, x0: number, n: number) => Array.from({ length: n }, (_, i) => [
  path(`${room}${i}`, [["M", x0 + 0.5, 1 + i], ["L", x0 + 9.5, 1 + i]]), path(`${room}${i}b`, [["M", x0 + 0.8, 1 + i], ["L", x0 + 9.2, 1 + i]])]).flat();
const seats = [...rows("T", 40, 12), ...rows("TV", 60, 12), ...rows("U", 80, 4)];

// 3 m wide, straight sides z = 20 .. 24, then a half circle of radius 1.5 to z = 25.5
const tower: Point[] = [[40, 20], [43, 20], ...Array.from({ length: 13 }, (_, i): Point => [41.5 + 1.5 * Math.cos((i * Math.PI) / 12), 24 + 1.5 * Math.sin((i * Math.PI) / 12)])];

const floor = {
  id: "B/F01",
  primitives: [
    path("c", [...sq(0, 0, 20, 10), ...sq(2, 2, 2.5, 2.5), ...circle, ...sq(7, 7, 7.1, 7.1), ...sq(8, 2, 9, 2.3), ...sq(10, 2, 14, 6)]),
    path("r", [...sq(-10, 0, 0, 10), ...sq(2, 2, 2.5, 2.5)]), // same square pillar seen from the next space: one pillar
    path("s", sq(30, 0, 34, 6)), path("s2", sq(30, 10, 33, 15)), path("E", sq(50, 20, 52, 22)), path("EV", sq(52, 20, 54, 22)), path("s3", [["M", 40, 20], ["L", 43, 20], ["L", 43, 24], ["C", 43, 26, 40, 26, 40, 24], ["Z"]]),
    ...treads, ...rails, ...seats, ...flights,
    ...[40, 60, 80].map((x, i) => path(`room${i}`, sq(x, 0, x + 10, 14))),
    path("w", sq(20, 0, 24, 4)), path("w2", sq(4, 10, 8, 14)),
  ],
  spaces: [
    space("c", "corridor", "c", [[0, 0], [20, 0], [20, 10], [0, 10]]),
    space("r", "room", "r", [[-10, 0], [0, 0], [0, 10], [-10, 10]]),
    space("s", "stair", "s", [[30, 0], [34, 0], [34, 6], [30, 6]]),
    space("s2", "stair", "s2", [[30, 10], [33, 10], [33, 15], [30, 15]]),
    space("s3", "stair", "s3", tower), // a round-ended stair tower, no tread lines
    space("E", "elevator", "E", [[50, 20], [52, 20], [52, 22], [50, 22]]),
    space("EV", "room", "EV", [[52, 20], [54, 20], [54, 22], [52, 22]]), // a shaft east of it, between it and the corridor node
    ...["T", "TV", "U"].map((id, i) => space(id, "room", `room${i}`, [[40 + 20 * i, 0], [50 + 20 * i, 0], [50 + 20 * i, 14], [40 + 20 * i, 14]])),
    space("w", "washroom", "w", [[20, 0], [24, 0], [24, 4], [20, 4]]), // no door in the graph, east of the corridor
    space("w2", "washroom", "w2", [[4, 10], [8, 10], [8, 14], [4, 14]]),
  ],
  features: [{ id: "f0", kind: "stair_lines", shapeIds: [...treads, ...rails, ...seats, ...flights].map((p) => p.id) }],
} as unknown as Floor;
const graph = {
  nodes: [{ id: "x", floorId: "B/F01", point: [10, -1] as Point, kind: "exit" as const },
    { id: "x2", floorId: "B/F01", point: [10.6, -0.5] as Point, kind: "exit" as const }, // a second node at the same door
    { id: "h", floorId: "B/F01", point: [15, 3] as Point, kind: "corridor" as const },
    { id: "h2", floorId: "B/F01", point: [56, 21] as Point, kind: "corridor" as const },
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
  const [s, s2] = of("stair");
  assert.ok(Math.abs(Math.sin(s.rot)) < 1e-6); // local +z along world z, across treads drawn along x
  assert.deepEqual([s.x, s.z, s.w, s.d, s.treads, s.flights], [32, 3, 4, 6, 10, 1]); // 4 m wide, full-width treads: straight
  assert.deepEqual([s2.treads, s2.flights], [8, 2]); // two side-by-side groups: a switchback, treads per flight
});

test("stair in a round-ended tower: box shortened until it is inside the curved wall", () => {
  const s = of("stair").find((p) => p.x > 39)!;
  assert.equal(s.w, 3); // only the run is shortened
  assert.ok(s.d! < 5.5 && s.d! > 3.5);
  const ux = Math.sin(s.rot), uz = Math.cos(s.rot);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const hx: number = a * (s.w! / 2 - 0.1), hz: number = b * (s.d! / 2 - 0.1);
    assert.ok(inside([s.x + hx * uz + hz * ux, s.z - hx * ux + hz * uz], tower));
  }
});

test("elevator faces toward the nearest corridor node, but not onto another shaft", () => {
  const [e] = of("elevator");
  assert.ok(Math.abs(Math.cos(e.rot)) > 0.99); // +-z, not +x into the shaft EV
});

test("entrance stands on the nearest edge facing out, once per door", () => {
  const [e, ...more] = of("entrance");
  assert.equal(more.length, 0);
  assert.deepEqual([e.x, e.z], [10, 0]);
  assert.ok(Math.abs(Math.abs(e.rot) - Math.PI) < 1e-3); // -z: out of the corridor at z = 0
});

const arc = (r: number, a0 = 0, a1 = 1.2, n = 4): Point[] => Array.from({ length: n + 1 }, (_, k) => [r * Math.cos(a0 + ((a1 - a0) * k) / n), r * Math.sin(a0 + ((a1 - a0) * k) / n)]);

test("curved seating: seats 0.54 m apart along each whole row, rising away from the centre, radial aisle dropped", () => {
  const props = seating([...[5, 6, 7, 8, 9].map((r) => arc(r)), [[5, 0.6], [9, 0.6]]], null);
  const ys = [...new Set(props.map((p) => p.y))].sort();
  assert.deepEqual(ys, [0, 0.15, 0.3, 0.45, 0.6]); // r = 5 .. 9
  const front = props.filter((p) => p.y === 0);
  const L = 4 * 2 * 5 * Math.sin(0.15); // the r = 5 polyline: 4 chords of 0.3 rad
  assert.equal(front.length, Math.floor(L / 0.54)); // along the row, not one per segment
  for (let i = 1; i < front.length; i++) assert.ok(Math.abs(Math.hypot(front[i].x - front[i - 1].x, front[i].z - front[i - 1].z) - 0.54) < 0.02);
  for (const p of props) assert.ok(Math.sin(p.rot) * p.x + Math.cos(p.rot) * p.z > 0); // +z points away from (0, 0)
});

test("seating: rows across a whole fan of blocks, one row per seat drawn front and back", () => {
  // three blocks of seat cells: front and back edges 0.45 apart, rows 0.9 apart, short dividers between seats
  const lines: Point[][] = [];
  for (const [a0, a1] of [[0, 0.5], [0.6, 1.1], [1.2, 1.7]])
    for (let i = 0; i < 10; i++) {
      const r = 10 + 0.9 * i;
      lines.push(arc(r, a0, a1), arc(r + 0.45, a0, a1));
      for (let k = 0; k <= 8; k++) lines.push([[r * Math.cos(a0 + k / 16), r * Math.sin(a0 + k / 16)], [(r + 0.45) * Math.cos(a0 + k / 16), (r + 0.45) * Math.sin(a0 + k / 16)]]);
    }
  const props = seating(lines, null);
  assert.equal(new Set(props.map((p) => p.y)).size, 10);
  const angles = props.map((p) => Math.atan2(p.z, p.x));
  assert.ok(Math.min(...angles) < 0.1 && Math.max(...angles) > 1.6); // all three blocks
  const radii = props.map((p) => Math.hypot(p.x, p.z));
  assert.ok(radii.every((r) => Math.abs(r - 10 - 0.9 * Math.round((r - 10) / 0.9)) < 0.1)); // on the front edges only
});

test("seating: a tall theatre rises within the storey, rows evenly", () => {
  const props = seating(Array.from({ length: 21 }, (_, i): Point[] => [[0, 0.9 * i], [10, 0.9 * i]]), null);
  const ys = [...new Set(props.map((p) => p.y!))].sort((a, b) => a - b);
  assert.equal(ys.length, 21);
  assert.ok(ys.at(-1)! <= 3.6 - 2.1 + 1e-9); // shell height less door headroom, not 20 x 0.15 = 3 m
  assert.ok(Math.abs(ys[1] - 1.5 / 20) < 0.006);
});

test("seating: two overlapping lines of one row give one seat per place", () => {
  const rows: Point[][] = Array.from({ length: 5 }, (_, i) => [[0, i], [10, i]]);
  const seats = seating([...rows, [[8, 0], [16, 0]]], null).filter((p) => p.y === 0);
  for (const p of seats) assert.ok(seats.every((q) => q === p || Math.hypot(q.x - p.x, q.z - p.z) >= 0.27));
});

test("no seating from ladders, catwalk rails or a few steps", () => {
  const rungs: Point[][] = Array.from({ length: 20 }, (_, i) => [[0, 0.3 * i], [0.5, 0.3 * i]]);
  const rails: Point[][] = [[[0, 0], [0, 6]], [[0.5, 0], [0.5, 6]], [[3, 0], [3, 20]], [[3.6, 0], [3.6, 20]], [[10, 0], [10, 20]], [[20, 0], [20, 20]]];
  assert.deepEqual(seating([...rungs, ...rails], null), []);
  const steps: Point[][] = Array.from({ length: 12 }, (_, i) => [[0, 0.3 * i], [4, 0.3 * i]]); // a wide stair, 0.3 m apart
  assert.deepEqual(seating(steps, null), []);
});

test("seating: rooms with at least 5 seat rows, not V (shaft or plant) spaces", () => {
  const s = of("seating");
  assert.ok(s.every((p) => p.x > 40 && p.x < 50)); // not TV (a V space) nor U (4 rows)
  assert.equal(new Set(s.map((p) => p.y)).size, 12);
  assert.equal(s.length, 12 * Math.floor(9 / 0.54)); // each row drawn twice is seated once
});

test("door: one leaf, two side by side on the wall line in an opening two leaves wide", () => {
  const door = (w?: number) => ({ nodes: [{ id: "d", floorId: "B/F01", point: [5, 10] as Point, kind: "door" as const, rot: Math.PI, w }], edges: [] });
  const at = (w?: number) => floorProps(floor, { mpp: 1, origin: [0, 0] }, door(w)).filter((p) => p.kind === "door").map((p) => [+(p as BoxProp).x.toFixed(2), (p as BoxProp).z]).sort();
  assert.deepEqual([at(), at(1), at(2)], [[[5, 10]], [[5, 10]], [[4.5, 10], [5.5, 10]]]);
});

test("washroom sign: beside its corridor door facing the corridor, else on its edge nearest a corridor node", () => {
  const w = props.filter((p) => p.kind === "washroom") as BoxProp[];
  const by = (x: number) => w.find((p) => Math.abs(p.x - x) < 0.5)!;
  const d = by(4.2); // door at (5, 10) facing -z: 0.8 m along the wall, 0.03 m into the corridor
  assert.deepEqual([d.x, d.z, Math.abs(d.rot)], [4.2, 9.97, 3.142]);
  const e = by(20);
  assert.deepEqual([e.x, e.z, e.rot], [19.97, 2, -1.571]); // west edge, facing -x toward the corridor
});
