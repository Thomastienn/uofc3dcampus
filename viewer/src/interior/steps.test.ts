import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../schema/floorplan";
import { MIN_TOP } from "./authored.ts";
import { levelPieces, levelProps, stepSets, type Line, type Seg } from "./steps.ts";

const seg = (x0: number, z0: number, x1: number, z1: number): Seg => [[x0, z0], [x1, z1]];
const corridor: Point[] = [[0, 0], [30, 0], [30, 4], [0, 4]];
const inCorridor = (...s: Seg[]): Line[] => s.map((l) => ({ s: l, walls: corridor.map((p, i): Seg => [p, corridor[(i + 1) % 4]]) }));

test("tread lines a step apart are a step set; long pairs and triples are rails", () => {
  assert.deepEqual(stepSets([seg(5, 1, 5, 3), seg(5.3, 1, 5.3, 3), seg(5.6, 1, 5.6, 3)]), [[0, 1, 2]]);
  assert.deepEqual(stepSets([0, 0.3, 0.6].map((z) => seg(0, z, 8, z))), []);
  assert.equal(stepSets([0, 0.3, 0.6, 0.9].map((z) => seg(0, z, 8, z)))[0].length, 4); // wide outdoor steps
  assert.deepEqual(stepSets([seg(5, 1, 5, 3), seg(9, 1, 9, 3)]), []); // too far apart: not treads
});

test("steps box spans its treads, +z across them", () => {
  const [p] = levelProps(inCorridor(seg(5, 1, 5, 3), seg(5.3, 1, 5.3, 3), seg(5.6, 1, 5.6, 3)));
  assert.deepEqual({ ...p, rot: Math.abs(p.rot) }, { kind: "steps", x: 5.3, z: 2, rot: Math.round((Math.PI / 2) * 1000) / 1000, w: 2, d: 0.6, treads: 3 });
});

test("a ramp lies between its end lines; its edges along it are rails", () => {
  // end lines across the corridor at x 10 and 16, wall to a rail 1.5 m off the wall, which runs past both
  const props = levelProps(inCorridor(seg(10, 0, 10, 1.5), seg(16, 0, 16, 1.5), seg(9, 1.5, 17, 1.5)));
  const ramp = props.find((p) => p.kind === "ramp")!;
  assert.deepEqual([ramp.x, ramp.z, ramp.d, ramp.w], [13, 0.75, 6, 1.5]);
  assert.deepEqual(props.filter((p) => p.kind === "rail").map((p) => [p.x, p.z, p.d]), [[13, 1.5, 8]]);
});

test("a line along a wall stays a rail, short ticks are dropped", () => {
  const props = levelProps(inCorridor(seg(2, 0.1, 9, 0.1), seg(3, 0, 3, 0.4)));
  assert.deepEqual(props.map((p) => p.kind), ["rail"]);
});

test("rail posts at both ends, no further apart than 2 m", () => {
  const posts = levelPieces("rail", 0.05, 5).filter((p) => p.h > 0.5).map((p) => p.z);
  assert.deepEqual([posts[0], posts.at(-1), posts.length], [-2.5, 2.5, 4]);
});

test("a skewed ramp: end lines that do not overlap across, on the rail they share", () => {
  const props = levelProps(inCorridor(seg(10, 4, 10, 2.5), seg(16, 1, 16, 2.6), seg(10, 2.5, 16, 1)));
  const ramp = props.find((p) => p.kind === "ramp")!;
  assert.equal(Math.round(ramp.rot * 100), Math.round(Math.atan2(6, -1.5) * 100)); // +z along the rail
  assert.deepEqual(props.filter((p) => p.kind === "rail").length, 1);
});

test("step and ramp decks top out over the plan overlay, which buries anything lower", () => {
  for (const kind of ["steps", "ramp"] as const)
    for (const b of levelPieces(kind, 2, 3, 4)) assert.ok(b.y + b.h / 2 >= MIN_TOP, `${kind} ${b.part} top ${b.y + b.h / 2}`);
});

test("a curved wall drawn in pieces is one line, not a step set, though a short arc runs a step off it", () => {
  const arc = (r: number, a0: number, a1: number, n: number) => Array.from({ length: n }, (_, i): Seg => {
    const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n;
    return [[r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)]];
  });
  assert.deepEqual(stepSets([...arc(4, 0, Math.PI, 40), ...arc(3.75, 0.4, 0.6, 3)]), []);
});

test("an end line pairs with the one on its own rail, not a nearer one across a flat gap between two ramps", () => {
  const props = levelProps(inCorridor(seg(9, 1.5, 9, 4), seg(2, 1.5, 2, 4), seg(14.5, 1.5, 14.5, 4), seg(21.5, 1.5, 21.5, 4),
    seg(2, 1.5, 9, 1.5), seg(14.5, 1.5, 21.5, 1.5)));
  assert.deepEqual(props.filter((p) => p.kind === "ramp").map((p) => p.x).sort((a, b) => a - b), [5.5, 18]);
});

test("a line across a room from wall to wall, in one piece or bent, is the edge of a floor level; so are lines a seat row apart", () => {
  const kinds = (...s: Seg[]) => levelProps(inCorridor(...s).map((l) => ({ ...l, room: true }))).map((p) => [p.kind, p.w, p.d]);
  assert.deepEqual(kinds(seg(5, 0.1, 5, 3.9)), [["steps", 3.8, 0]]);
  assert.deepEqual(kinds(seg(5, 0, 5.5, 2), seg(5.5, 2, 5, 4)).map(([k]) => k), ["steps", "steps"]);
  assert.deepEqual(kinds(seg(5, 1, 5, 3), seg(6, 1, 6, 3), seg(7, 1, 7, 3)).map(([k]) => k), ["steps", "steps", "steps"]);
  assert.deepEqual(kinds(seg(5, 1, 5, 3), seg(8, 1, 8, 3)).map(([k]) => k), ["rail", "rail"]);
});
