import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";
import { park } from "../osmGround.ts";
import { accessible, clearCars, hatch, stallLines, type Stall } from "./lots.ts";
import { hatchedKerbs, bump, onLine } from "./kerbs.ts";
import { arrow, put, word } from "./symbols.ts";
import { lay } from "./coat.ts";
import { groundPaint } from "./paint.ts";
import { ARROWS } from "./seen.ts";

const rect = (w: number, d: number): Point[] => [[0, 0], [w, 0], [w, d], [0, d], [0, 0]];
const near = (a: number, b: number) => Math.abs(a - b) < 0.02;

test("stall lines stand on both sides of every parked car, in the lot", () => {
  const stalls: Stall[] = [], cars = park([rect(60, 40)], [], undefined, stalls), lines = stallLines(stalls, 2.7, 5.5);
  assert.ok(stalls.length > cars.length / 3);
  const mid = lines.map((l) => (l[0][0] + l[1][0]) / 2);
  for (let i = 0; i < cars.length; i += 3) for (const s of [-1.35, 1.35])
    assert.ok(lines.some((l, k) => Math.abs(mid[k] - cars[i] - s) < 0.06 && Math.min(l[0][1], l[2][1]) < cars[i + 1] && Math.max(l[0][1], l[2][1]) > cars[i + 1]), `car at ${cars[i]}, ${cars[i + 1]}`);
  assert.ok(lines.flat().every(([x, z]) => x > -0.1 && x < 60.1 && z > -0.01 && z < 40.01));
  // two stalls head to head share one line of 11 m
  assert.ok(lines.some((l) => near(Math.abs(l[2][1] - l[0][1]), 11)));
  assert.equal(new Set(lines.map((l) => l.join())).size, lines.length);
});

test("accessible spaces: one symbol for each car, inside the outline; hatched boxes hold no car", () => {
  const box = rect(5.4, 5.5), one = accessible(box, 2).filter((m) => m.color === "blue");
  assert.equal(one.length, 2);
  for (const m of one) assert.ok(m.ring.every((p) => inside(p, box)));
  assert.deepEqual(clearCars([1, 1, 0, 9, 9, 3], [box]), [9, 9, 3]);
  assert.ok(hatch(box).length > 6);
});

test("symbols face the way traffic goes", () => {
  const ys = (t: string) => arrow(t)!.flat();
  assert.ok(Math.max(...ys("through").map((p) => p[1])) > 1.4 && ys("left").some((p) => p[0] < -0.8) && ys("right").some((p) => p[0] > 0.8));
  assert.equal(arrow("none"), null);
  for (const [, , , turn] of ARROWS) assert.ok(arrow(turn));
  assert.deepEqual(put([[[1, 0]]], [0, 0], [0, -1]), [[[1, 0]]]); // going north, the right is east
  assert.equal(word("BUS ZONE", 1).length, "BUSZONE".split("").reduce((n, c) => n + word(c, 1).length, 0));
});

test("bumps cross the road they are on; the terminal's kerb is hatched on its side", () => {
  const w = { id: "way/4609305", cls: "tertiary", pts: [[180, 0], [180, 300]] as Point[], h: 4, one: true, tags: {} };
  assert.ok(bump([180.4, 20], [w])!.every(([x, z]) => near(Math.abs(x - 180), 3.65) && near(Math.abs(z - 20), 0.45)));
  assert.equal(bump([190, 20], [w]), null);
  assert.ok(hatchedKerbs([w]).flat().every(([x]) => x > 181 && x < 184)); // a and b are east of the line
  assert.deepEqual(onLine(w.pts, [182, 50]), { s: 50, d: 2, right: false });
});

test("a line over a crest is cut there and stays on the ground; on even ground it is one piece", () => {
  const crest = (x: number) => -Math.abs(x - 5) * 0.05, line: Point[] = [[0, 0], [10, 0], [10, 0.1], [0, 0.1]];
  const pieces = lay(line, crest)!;
  assert.equal(pieces.length, 2);
  assert.ok(pieces.flat().filter(([x]) => x === 5).length === 4);
  assert.equal(lay(line, (x) => x * 0.08)!.length, 1);
});

test("groundPaint puts road, path and lot paint on its own fill", () => {
  const stalls: Stall[] = [];
  park([rect(60, 40)], [], undefined, stalls);
  const marks = groundPaint({ ways: [{ id: "", cls: "tertiary", pts: [[0, 60], [80, 60]], h: 4.5, one: false, tags: {} }], paths: [[[0, 80], [30, 80]]], crossings: [], lanes: [], bumps: [], stalls: [stalls], spaces: [], stall: [2.7, 5.5] });
  const at = (on: string) => marks.filter((m) => m.on === on && m.color === "yellow").flatMap((m) => m.ring).filter(([x, z]) => x >= -1 && x < 90 && z >= 0 && z < 100);
  assert.ok(at("path").every((p) => Math.abs(p[1] - 80) < 0.1) && at("path").length > 0);
  assert.ok(at("parking").every((p) => p[1] <= 40.01) && at("parking").length > 100);
  assert.ok(at("road").every((p) => Math.abs(p[1] - 60) < 0.5) && at("road").length === 4);
});
