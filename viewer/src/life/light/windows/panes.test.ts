import assert from "node:assert/strict";
import { test } from "node:test";
import { atOnce } from "../../../paced.ts";
import { cutGlass } from "./cut.ts";
import { findPanes, HIGH, LEFT, LOW, RIGHT, type Part, type V3 } from "./panes.ts";
import { SWITCH } from "./rooms.ts";
import { rooms, storeys } from "./spaces.ts";

/** A mesh of upright rectangles facing south (+z): [x0, x1, y0, y1, z]. */
const wall = (mat: string, ...rects: number[][]): Part => ({
  mat, pos: rects.flatMap(([a, b, c, d, z]) => [a, c, z, b, c, z, b, d, z, a, d, z]), index: rects.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + 4 * i)),
});
const widths = (parts: Part[]) => atOnce(findPanes(parts)).flatMap((s) => s.panes.map((p) => [p.u1 - p.u0, p.v1 - p.v0].map((v) => +v.toFixed(2))));

test("a sheet is cut at the bars across it, not at a fixed pitch", () => {
  const glass = wall("cf_glass_clear", [0, 3, 0, 3, 0]), up = wall("cf_mullion_black", [0.97, 1.03, 0, 3, 0.1]), level = wall("cf_mullion_black", [1, 3, 1.97, 2.03, 0.08]);
  assert.deepEqual(widths([glass, up, level]).sort(), [[1, 3], [2, 1], [2, 2]]);
});

test("a bar behind the glass, far out of it or as wide as a wall cuts nothing", () => {
  const glass = wall("cf_glass_clear", [0, 2, 0, 3, 0]);
  assert.deepEqual(widths([glass, wall("cf_mullion_black", [0.97, 1.03, 0, 3, -0.1], [0.97, 1.03, 0, 3, 0.8], [0.6, 1.4, 0, 3, 0.1])]), [[2, 3]]);
});

test("glass on the edge of a thin pane, under a centimetre wide, still has a room behind it", () => {
  const sheets = atOnce(findPanes([wall("cf_glass_dark", [0, 0.009, 1, 2, 0])]));
  assert.equal(rooms(sheets, 1).size, 1);
});

test("without bars a wide sheet gets panes of about 1.6 m, framed where the model has nothing", () => {
  const [s] = atOnce(findPanes([wall("cf_glass_clear", [0, 6.4, 0, 3, 0]), wall("cf_mullion_black", [-0.03, 0.03, 0, 3, 0.1])]));
  assert.equal(s.panes.length, 4);
  assert.deepEqual(s.panes.map((p) => p.bars), [LEFT, 0, 0, 0]);
  assert.equal(s.panes.some((p) => p.bars & (RIGHT | LOW | HIGH)), false);
});

test("by day no room is lit, at night all are, and at dusk the far view shows as many as the near one", () => {
  const js = SWITCH.replace(/float (cf\w+)\((.*?)\)/g, (_, name, args) => `function ${name}(${args.replaceAll("float ", "")})`);
  const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const smoothstep = (a: number, b: number, x: number) => ((t) => t * t * (3 - 2 * t))(clamp((x - a) / (b - a), 0, 1));
  const { cfSwitched, cfAwake } = new Function("clamp", "mix", "smoothstep", `${js}\nreturn { cfSwitched, cfAwake };`)(clamp, mix, smoothstep);
  for (const night of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
    const lit = Array.from({ length: 1000 }, (_, i) => cfSwitched((i + 0.5) / 1000, night)), share = lit.reduce((a, b) => a + b) / 1000;
    assert.ok(Math.abs(share - cfAwake(night)) < 0.02, `${night}: ${share} near, ${cfAwake(night)} far`);
    if (night === 0 || night === 1) assert.ok(lit.every((l) => l === night));
  }
});

test("spandrel glass has no panes", () => assert.deepEqual(widths([wall("cf_glass_spandrel", [0, 3, 0, 3, 0])]), []));

test("storeys lie between the rows of windows", () => {
  const { h, at } = storeys([0, 1, 2, 3].map((k) => [k * 3.6 + 0.9, k * 3.6 + 3, 10]));
  for (let k = 1; k < 4; k++) {
    const floor = at + Math.round((k * 3.6 - at) / h) * h;
    assert.ok(floor > (k - 1) * 3.6 + 2.95 && floor < k * 3.6 + 0.95, `floor ${floor} by ${k * 3.6}`);
  }
});

test("a pane looks into one room, and rooms are wider than a pane", () => {
  const sheets = atOnce(findPanes([wall("cf_glass_clear", ...Array.from({ length: 12 }, (_, i) => [i * 2, i * 2 + 1.4, 1, 3, 0]))])), all = rooms(sheets, 1);
  assert.equal(all.size, 12);
  for (const [p, r] of all) assert.ok(r.u0 <= p.u0 && r.u1 >= p.u1 && r.v0 <= p.v0 && r.v1 >= p.v1 && r.u1 - r.u0 > 2.5);
  assert.ok(new Set([...all.values()].map((r) => r.seed)).size > 1);
});

test("the cut glass covers what the sheet did, a pane's corners on its own edges", () => {
  const parts = [wall("cf_glass_clear", [0, 5, 0, 3, 0]), wall("cf_mullion_black", [1.97, 2.03, 0, 3, 0.1])], c = atOnce(cutGlass(parts, 1)).get(0)!;
  const at = (i: number): V3 => [0, 1, 2].map((k) => [0, 1, 2].reduce((s, t) => s + c.share[3 * i + t] * (parts[0].pos[3 * c.from[3 * i + t] + k]), 0)) as V3;
  let area = 0;
  for (let i = 0; i < c.index.length; i += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => at(c.index[i + k]));
    area += ((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2; // signed: it still faces the same way
  }
  assert.ok(Math.abs(area - 15) < 1e-3, `${area}`);
  for (let i = 0; i < c.pane.length; i += 4) assert.ok([0, c.pane[i + 2]].includes(c.pane[i]) && [0, c.pane[i + 3]].includes(c.pane[i + 1]));
});
