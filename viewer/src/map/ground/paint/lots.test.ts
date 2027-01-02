import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";
import { park } from "../osmGround.ts";
import { accessible, clearCars, hatch, rowLines, rowStalls, stallLines, type Stall } from "./lots.ts";
import { hatchedKerbs, onLine } from "./kerbs.ts";
import { cells, hockey, hoop, soccer, tennis } from "./fields.ts";
import { ROWS } from "./rows.ts";
import { WORDS } from "./strokes.ts";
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

test("a row read off the aerial: stalls right of its head line, or on both sides, none on an island, cars in every lot by its rows", () => {
  const one = rowStalls([0, 0, 26, 0, 10], 0), two = rowStalls([0, 0, 26, 0, 10, 0, 5.3, true, [4]], 3);
  assert.deepEqual([one.length, two.length], [10, 18]);
  assert.ok(one.every((s) => near(s.p[1], 2.65)) && two.filter((s) => s.row === 6).every((s) => near(s.p[1], -2.65)));
  assert.equal(rowLines([0, 0, 26, 0, 10]).length, 11);
  const lean = rowLines([0, 0, 26, 0, 10, 45, 5])[0];
  assert.ok(near(Math.max(...lean.map((p) => p[0])), 5 + 0.046) && Math.max(...lean.map((p) => p[1])) > 4.9);
  const stalls: Stall[] = [], cars = park([rect(26, 30)], [], undefined, stalls, [[0, 0, 26, 0, 10]]);
  assert.equal(stalls.length, 10);
  assert.ok(cars.length > 0 && cars.every((v, i) => i % 3 !== 1 || near(v, 2.65) || near(v, 2.7)));
  for (const r of ROWS) assert.ok(r[4] > 1 && Math.abs(Math.hypot(r[2] - r[0], r[3] - r[1]) / r[4] - ((r[6] ?? 5.3) < 4 ? 6.4 : 2.6)) < 1, r.join());
});

test("hockey, tennis and basketball lines stay in their outlines", () => {
  const box = (rings: Point[][]) => [0, 1].flatMap((i) => [Math.min(...rings.flat().map((p) => p[i])), Math.max(...rings.flat().map((p) => p[i]))]);
  const within = (rings: Point[][], want: number[]) => box(rings).forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.11, `${box(rings)}`));
  within(hockey(), [-752.3, -634.2, 60.2, 115.2]);
  const [x0, x1, z0, z1] = box(tennis([0, 0]));
  assert.ok(Math.abs(Math.hypot(x1 - x0, z1 - z0) - Math.hypot(23.78, 10.98)) < 6 && Math.abs(x0 + x1) < 0.1 && Math.abs(z0 + z1) < 0.1);
  const key = hoop([0, 0], 0).flat(); // it reaches 6.85 m from its baseline, and not behind it
  assert.ok(Math.max(...key.map((p) => Math.hypot(...p))) < 7.7 && Math.min(...key.map((p) => -p[1])) > -0.1);
});

test("a soccer field's lines stay in its outline; every word has letters", () => {
  const f = soccer([0, 0], 90, 100, 60, 40.3, true).flat();
  assert.ok(near(Math.max(...f.map((p) => p[0])), 50) || Math.max(...f.map((p) => p[0])) < 50.1);
  assert.ok(Math.max(...f.map((p) => Math.abs(p[1]))) < 30.1);
  for (const { text } of WORDS) for (const c of text.replaceAll(" ", "")) assert.ok(word(c, 1).length, c);
});

test("accessible spaces: one symbol for each car, inside the outline; hatched boxes hold no car", () => {
  const box = rect(5.4, 5.5), one = accessible(box, 2).filter((m) => m.color === "blue");
  assert.equal(one.length, 2);
  for (const m of one) assert.ok(m.ring.every((p) => inside(p, box)));
  assert.deepEqual(clearCars([1, 1, 0, 9, 9, 3], [box]), [9, 9, 3]);
  const bars = hatch(box, 45).slice(box.length);
  assert.ok(bars.length > 6);
  for (const [a, b] of bars) assert.ok(near(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) && (a[0] - b[0]) * (a[1] - b[1]) < 0, "a bar runs south-west to north-east");
});

test("symbols face the way traffic goes", () => {
  const ys = (t: string) => arrow(t)!.flat();
  assert.ok(Math.max(...ys("through").map((p) => p[1])) > 1.4 && ys("left").some((p) => p[0] < -0.8) && ys("right").some((p) => p[0] > 0.8));
  assert.equal(arrow("none"), null);
  for (const [, , , turn] of ARROWS) assert.ok(arrow(turn));
  assert.deepEqual(put([[[1, 0]]], [0, 0], [0, -1]), [[[1, 0]]]); // going north, the right is east
  assert.equal(word("BUS ZONE", 1).length, "BUSZONE".split("").reduce((n, c) => n + word(c, 1).length, 0));
});

test("the bars of a hatched box leave the words in it free", () => {
  const box: Point[] = [[0, 0], [20, 0], [20, 4], [0, 4]], far = (bars: Point[][]) => Math.min(...bars.slice(4).map((q) => Math.abs((q[0][0] + q[2][0]) / 2 - 10)));
  const all = hatch(box, 0), some = hatch(box, 0, [[10, 2]]);
  assert.ok(far(all) < 1 && far(some) >= 3 && some.length > 10);
});

test("the terminal's kerb is hatched on its side", () => {
  const w = { id: "way/4609305", cls: "tertiary", pts: [[180, 0], [180, 300]] as Point[], h: 4, one: true, tags: {} };
  const at = hatchedKerbs([w]).map((r) => r[0][0]);
  assert.ok(at.some((x) => x > 181 && x < 184)); // a and b are east of the line
  assert.ok(at.some((x) => x > 212) && at.every((x) => x > 181 && x < 217.3)); // where the road is wider, along its own kerb and on its road's side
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
  const marks = groundPaint({ ways: [{ id: "", cls: "tertiary", pts: [[0, 60], [80, 60]], h: 4.5, one: false, tags: {} }], paths: [[[0, 80], [30, 80]]], crossings: [], lanes: [], stalls: [stalls], spaces: [], rows: [], surface: () => null, stall: [2.7, 5.5] });
  const at = (on: string) => marks.filter((m) => m.on === on && m.color === "yellow").flatMap((m) => m.ring).filter(([x, z]) => x >= -1 && x < 90 && z >= 0 && z < 100);
  assert.ok(at("path").every((p) => Math.abs(p[1] - 80) < 0.1) && at("path").length > 0);
  assert.ok(at("parking").every((p) => p[1] <= 40.01) && at("parking").length > 100);
  assert.ok(at("road").every((p) => Math.abs(p[1] - 60) < 0.5) && at("road").length === 4);
});

test("the cells of a box are 1 m at most and cover it once", () => {
  const all = cells(-0.05, -2.18, -3, -6.65), size = (r: Point[]) => [0, 1].map((i) => Math.max(...r.map((p) => p[i])) - Math.min(...r.map((p) => p[i])));
  assert.ok(all.every((r) => size(r).every((v) => v <= 1 + 1e-9)));
  assert.ok(Math.abs(all.reduce((s, r) => s + size(r)[0] * size(r)[1], 0) - 2.95 * 4.47) < 1e-9);
  assert.deepEqual(size(all.flat()).map((v) => Math.round(v * 100) / 100), [2.95, 4.47]);
});
