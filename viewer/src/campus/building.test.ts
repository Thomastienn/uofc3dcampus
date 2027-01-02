import assert from "node:assert/strict";
import { test } from "node:test";
import type { Floor, Point } from "../../../schema/floorplan";
import { bakeBuilding, planWalls, wallRuns } from "./building.ts";

const sq = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const total = (rs: [Point, Point][]) => rs.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);

test("wallRuns leaves an edge drawn against a neighbour open", () => {
  const [a, b] = wallRuns([sq(0, 0, 10, 10), sq(10, 0, 20, 10)], 1);
  assert.equal(total(a), 30);
  assert.equal(total(b), 30);
});

test("wallRuns walls a gap a wall thick", () => {
  const [a] = wallRuns([sq(0, 0, 10, 10), sq(10.2, 0, 20, 10)], 1);
  assert.equal(total(a), 40);
});

test("wallRuns opens only the shared part of an edge", () => {
  // neighbour touches y 2..5 of the right edge: a doorway-sized opening
  const [a] = wallRuns([sq(0, 0, 10, 10), sq(10, 2, 20, 5)], 1);
  assert.equal(total(a), 37);
  assert.equal(a.filter(([p, q]) => p[0] === 10 && q[0] === 10).length, 2);
});

test("wallRuns opens the part of a slightly skewed neighbour edge that lies on the line", () => {
  // the neighbour's 27 m edge drifts 4.5 cm off: its far end is out of tolerance, the shared first 10 m are not
  const [a] = wallRuns([sq(0, 0, 10, 10), [[10, 0], [20, 0], [20, 27], [10.045, 27]]], 1);
  assert.equal(total(a), 30);
});

test("wallRuns keeps a wall that another edge only crosses", () => {
  const [a] = wallRuns([sq(0, 0, 10, 10), [[10.2, 0], [20, 0], [20, 10], [10.2, 10]], [[9, 4], [12, 4], [12, 6], [9, 6]]], 1);
  assert.equal(total(a), 40);
});

test("wallRuns puts no wall on a line across a space, where its outline runs out and back", () => {
  const [a] = wallRuns([[[0, 0], [10, 0], [10, 5], [2, 5], [10, 5], [10, 10], [0, 10]]], 1);
  assert.equal(total(a), 40);
  // a thin wall that stands in the space, 10 cm, stays: both faces and its end
  const [b] = wallRuns([[[0, 0], [10, 0], [10, 5], [2, 5], [2, 5.1], [10, 5.1], [10, 10], [0, 10]]], 1);
  assert.ok(Math.abs(total(b) - 56) < 1e-9);
});

test("planWalls walls the block of rooms inside a ring corridor from both sides, and leaves its door open", () => {
  const path = (r: Point[]) => [["M", ...r[0]], ...r.slice(1).map((p) => ["L", ...p]), ["Z"]];
  const outer = sq(0, 0, 20, 12), hole = sq(3, 3, 17, 9), pillar = sq(1, 1, 1.5, 1.5);
  const room: Point[] = [[3.2, 3.2], [8, 3.2], [8, 3], [9, 3], [9, 3.2], [16.8, 3.2], [16.8, 8.8], [3.2, 8.8]];
  const floor = { features: [], primitives: [{ id: "p", kind: "path", commands: [outer, hole, pillar].flatMap(path) }], spaces: [
    { id: "c", kind: "corridor", polygon: outer, centroid: [10, 6], shapeIds: ["p"] },
    { id: "r", kind: "room", polygon: room, centroid: [10, 6], shapeIds: [] }] } as unknown as Floor;
  const walls = planWalls(floor, 1), of = (k: number) => total(walls.filter((w) => w.space === k).map((w) => w.run as [Point, Point]));
  assert.ok(Math.abs(of(0) - (64 + 40 - 1)) < 1e-6); // its outline and the hole's, less the door; the pillar is a prop
  assert.ok(Math.abs(of(1) - (38.4 + 0.4 - 1)) < 1e-6);
});

test("planWalls puts no wall round a stair in the open, nor across its head at the rim of the hole it comes up through", () => {
  const gallery: Point[] = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]], stair = sq(6, 4, 8, 9);
  const length = (open?: true) => total(planWalls({ features: [], primitives: [], spaces: [{ kind: "room", polygon: gallery, shapeIds: [] }, { kind: "stair", polygon: stair, shapeIds: [], open }] } as unknown as Floor, 1).map((w) => w.run as [Point, Point]));
  assert.ok(Math.abs(length() - (38 + 12)) < 1e-6);
  assert.ok(Math.abs(length(true) - 38) < 1e-6); // the gallery's outline less the stair's 2 m
});

test("wallRuns walls every step of a curve, however short", () => {
  const curve: [number, number][] = [[0, 0], [5, 0], [5.02, 0.01], [5.03, 0.03], [5, 5], [0, 5]];
  assert.equal(wallRuns([curve], 1)[0].length, curve.length);
});

test("wallRuns leaves no scrap of wall where two open spaces meet at a small step", () => {
  const west: Point[] = [[0, 0], [10, 0], [10, 5], [10.02, 5], [10.02, 10], [0, 10]], east: Point[] = [[10.01, 0], [20, 0], [20, 10], [10.01, 10]];
  assert.deepEqual(wallRuns([west, east], 1).flat().filter((r) => r.every(([, y]) => y === 5)), []);
});

test("a number the plan prints that no labelled space has is kept; the building's name and the scale bar are not", () => {
  const path = (id: string, r: Point[]) => ({ id, kind: "path", bbox: [0, 0, 20, 12], commands: [["M", ...r[0]], ...r.slice(1).map((p) => ["L", ...p]), ["Z"]] });
  const text = (t: string, ...origin: Point) => ({ id: t, kind: "text", text: t, origin, bbox: [...origin, ...origin] });
  const floor = { id: "A/F01", level: "1", order: 1, annotations: { title: {} }, pageSize: [100, 100], walls: [], furniture: [], features: [{ id: "o", kind: "floor_outline", shapeIds: ["plate"], bbox: [0, 0, 20, 12] }],
    primitives: [path("plate", sq(0, 0, 20, 12)), text("101", 5, 5), text("102A", 12, 5), text("Art Building", 8, 8), text("10", 60, 60)],
    spaces: [{ id: "s0", kind: "room", label: "101", polygon: sq(1, 1, 9, 9), centroid: [5, 5], shapeIds: ["plate"] }] };
  const { floors } = bakeBuilding({ id: "A", floors: [floor] } as never, { floors: { "A/F01": { y: 0, mpp: 1, origin: [0, 0] } } } as never, { placedIds: new Set(["A"]), placedBoxes: [], blockKeys: new Set() });
  assert.deepEqual(floors[0].prints, [["102A", 12, 5]]);
});

test("a floor with traced walls is drawn from its image, and keeps the buildings around it only where the page is a drawing", () => {
  const path = (id: string, r: Point[], fill: number[]) => ({ id, kind: "path", fill, bbox: [r[0][0], r[0][1], r[2][0], r[2][1]], commands: [["M", ...r[0]], ...r.slice(1).map((p) => ["L", ...p]), ["Z"]] });
  const bake = (features: object[], stands?: () => boolean) => bakeBuilding({ id: "A", floors: [{ id: "A/F01", level: "1", order: 1, annotations: { title: {} }, pageSize: [100, 100], walls: [[[1, 1], [9, 1]]], furniture: [],
    features: [{ id: "n", kind: "neighbour_building", shapeIds: ["next"], bbox: [60, 60, 80, 80] }, ...features],
    primitives: [path("plate", sq(0, 0, 20, 12), [1, 1, 1]), path("next", sq(60, 60, 80, 80), [0.8, 0.8, 0.8])],
    spaces: [{ id: "s0", kind: "room", label: "101", polygon: sq(1, 1, 9, 9), centroid: [5, 5], shapeIds: [] }] }] } as never,
  { floors: { "A/F01": { y: 0, mpp: 1, origin: [0, 0] } } } as never, { placedIds: new Set(["A"]), placedBoxes: [], blockKeys: new Set(), stands });
  const outline = { id: "o", kind: "floor_outline", shapeIds: ["plate"], bbox: [0, 0, 20, 12] }, drawing = bake([outline]), scan = bake([]);
  assert.deepEqual([drawing.floors[0].raster, drawing.floors[0].cut, !!drawing.blocks], [true, null, true]);
  assert.deepEqual([scan.floors[0].raster, !!scan.blocks], [true, false]);
  assert.deepEqual([true, false].map((stands) => bake([outline], () => stands).blocks!.fillPos.length > 0), [true, false], "a neighbour that is gone today");
});
