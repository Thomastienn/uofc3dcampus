import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../schema/floorplan";
import { MIN_TOP } from "./authored.ts";
import { applyLevels, levelPieces, levelProps, stepSets, type Line, type Seg } from "./steps.ts";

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
  assert.deepEqual({ ...p, rot: Math.abs(p.rot) }, { kind: "steps", x: 5.3, z: 2, rot: Math.round((Math.PI / 2) * 1000) / 1000, w: 2, d: 0.6, treads: 3, land: 0.6 });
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
  const along = Math.atan2(6, -1.5), off = (((ramp.rot - along) % Math.PI) + Math.PI) % Math.PI;
  assert.ok(Math.min(off, Math.PI - off) < 0.01, `rot ${ramp.rot}`); // +z along the rail, up or down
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

test("steps and ramps climb towards the wall nearer ahead, landing short of it", () => {
  // treads across the corridor at x 25..25.6: the end wall x 30 is nearer than x 0, so +z runs +x
  const [s] = levelProps(inCorridor(seg(25, 1, 25, 3), seg(25.3, 1, 25.3, 3), seg(25.6, 1, 25.6, 3)));
  assert.equal(s.rot, Math.round((Math.PI / 2) * 1000) / 1000);
  // treads at x 4.4..5: the wall x 0 is nearer, so +z runs -x
  const [t] = levelProps(inCorridor(seg(4.4, 1, 4.4, 3), seg(4.7, 1, 4.7, 3), seg(5, 1, 5, 3)));
  assert.equal(t.rot, -Math.round((Math.PI / 2) * 1000) / 1000);
  // a ramp ending 0.6 m off the wall lands 0.5 m
  const ramp = levelProps(inCorridor(seg(23.4, 0, 23.4, 1.5), seg(29.4, 0, 29.4, 1.5), seg(23, 1.5, 29.8, 1.5))).find((p) => p.kind === "ramp")!;
  assert.deepEqual([Math.round(Math.sin(ramp.rot)), ramp.land], [1, 0.5]);
});

test("each tread is a riser higher, the last running on as the landing; a ramp rises 1:12 to at most 0.75 m", () => {
  const treads = levelPieces("steps", 2, 0.6, 3, undefined, 0.5).filter((b) => b.part === "tread");
  assert.deepEqual(treads.map((b) => Math.round((b.y + b.h / 2 - MIN_TOP) * 100)), [15, 30, 45]);
  assert.equal(Math.round((treads[2].z + treads[2].d / 2) * 100), 80); // d/2 + land
  const top = (d: number) => Math.max(...levelPieces("ramp", 1.5, d).map((b) => b.y + b.h / 2)) - MIN_TOP;
  assert.ok(Math.abs(top(6) - 0.5) < 0.02 && Math.abs(top(12) - 0.75) < 0.02, `${top(6)} ${top(12)}`);
});

test("a hand fix flips, lifts or relands the nearest steps or ramp within 1 m and reports the ones it misses", () => {
  const props = [{ kind: "steps" as const, x: 0, z: 0, rot: 0.5, w: 2, d: 0.6, land: 0.6 }, { kind: "ramp" as const, x: 5, z: 0, rot: 1, w: 1, d: 6 }];
  assert.deepEqual(applyLevels(props, [{ x: 0.3, z: 0, flip: true }, { x: 5, z: 0.5, rise: 0.3, land: 1 }, { x: 9, z: 9, flip: true }]), ["9,9"]);
  assert.deepEqual([props[0].rot, props[0].land], [Math.round((0.5 - Math.PI) * 1000) / 1000, 0]);
  assert.deepEqual([props[1].rot, (props[1] as { rise?: number }).rise, (props[1] as { land?: number }).land], [1, 0.3, 1]);
});
