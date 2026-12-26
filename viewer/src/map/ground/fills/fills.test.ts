import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBin } from "../../../bin.ts";
import { terrain } from "../terrain.ts";
import { decode, encode, RISE } from "./code.ts";
import { fill, GRID, laid, layer, squares, THIN } from "./shapes.ts";

type Rect = [x0: number, z0: number, x1: number, z1: number];
const RED = [1, 0, 0], BLUE = [0, 0, 1];
/** Rectangles as flat triangles, each at y over the ground, in the order they are drawn. */
const soup = (...rs: [Rect, y: number, color: number[]][]) => ({
  fillPos: rs.flatMap(([[a, b, c, d], y]) => [a, y, b, c, y, b, c, y, d, a, y, b, c, y, d, a, y, d]),
  fillCol: rs.flatMap(([, , c]) => Array(6).fill(c).flat()),
});
/** Two facets that meet along the diagonal of a 16 m square: one level, one climbing to 4 m. */
const hill = terrain({ datumM: 0, x0: 0, z0: 0, step: 8, nx: 2, nz: 2, buildings: {}, tin: { x0: 0, z0: 0, step: 8, n: 2, w: 2, h: 2, v: [0, 0, 0, 2, 2, 0, 2, 0, 0, 0, 2, 40], t: [0, 1, 2, 1, 0, 3] } });
const read = (raw: Uint8Array, y: (x: number, z: number) => number) => {
  const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer;
  return decode({ buf, ...parseBin<Parameters<typeof decode>[0]["head"]>(buf) }, y);
};
/** Area drawn in each colour, by its first channel that is on. */
function areas(ds: ReturnType<typeof decode>, grid: number) {
  const out = [0, 0, 0];
  for (const { pos, col, index } of ds) for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [index[k], index[k + 1], index[k + 2]].map((i) => 3 * i);
    out[[0, 1, 2].findIndex((i) => col[a + i])] += (Math.abs((pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) - (pos[c] - pos[a]) * (pos[b + 2] - pos[a + 2])) / 2) * grid * grid;
  }
  return out;
}

test("layer: of fills at one height the last drawn shows, whatever its colour did before", () => {
  const ring = (x0: number, x1: number) => [{ x: x0, y: 0 }, { x: x1, y: 0 }, { x: x1, y: 100 }, { x: x0, y: 100 }];
  const shown = layer([{ ring: ring(0, 300), color: "a" }, { ring: ring(100, 200).reverse(), color: "b" }, { ring: ring(150, 250), color: "a" }]);
  const area = (c: string) => shown.get(c)!.reduce((s, r) => s + r.reduce((t, p, i) => t + p.x * r[(i + 1) % r.length].y - r[(i + 1) % r.length].x * p.y, 0) / 2, 0);
  assert.equal(area("a"), 25000);
  assert.equal(area("b"), 5000);
});

test("squares: overlaps become one shape, lie on the ground's facets at their height, and hide what they cover", () => {
  const sq = [...squares(soup([[1, 1, 9, 9], -0.1, RED], [[5, 1, 15, 9], -0.1, RED], [[2, 2, 4, 4], -0.2, BLUE], [[10, 10, 12, 12], -0.2, BLUE]), hill).values()];
  const ds = read(encode(sq, GRID, false), hill.y), [red, , blue] = areas(ds, GRID);
  assert.ok(Math.abs(red - 14 * 8) < 0.1, `red ${red}`);
  assert.ok(Math.abs(blue - 4) < 0.1, `blue ${blue}: the one under the red is left out`);
  for (const { x, y, z, pos, col } of ds) for (let i = 0; i < pos.length; i += 3) {
    const over = y + pos[i + 1] * RISE - hill.y(x + pos[i] * GRID, z + pos[i + 2] * GRID);
    assert.ok(Math.abs(over - (col[i] ? -0.1 : -0.2)) <= RISE, `${over}`);
  }
});

test("fill: a hole that touches the outline stays open, shapes that touch stay two, and an outline that crosses itself fills no more than it holds", () => {
  const path = (r: number[][]) => r.map(([x, y]) => ({ x, y })), size = (r: number[][]) => r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + (x * v - u * y) / 2; }, 0);
  for (const [name, rings] of Object.entries({
    // a crosswalk's white: its bars touch the lines beside them
    hole: [[[51, 8], [10, 35], [16, 46], [57, 17], [54, 11], [67, 24], [112, 101], [108, 105], [96, 83], [55, 112], [50, 103], [91, 75], [85, 64], [43, 93], [71, 142], [68, 145], [0, 27], [4, 24], [6, 27], [43, 0]],
      [[107, 103], [66, 131], [61, 122], [102, 94]], [[32, 74], [38, 84], [80, 56], [74, 45]], [[21, 54], [27, 65], [69, 37], [63, 26]]],
    two: [[[90, 0], [43, 241], [19, 217], [84, 0]], [[84, 0], [18, 216], [0, 198], [39, 0]]],
    crossed: [[[53, 0], [46, 18], [123, 92], [160, 112], [160, 160], [133, 133], [134, 113], [122, 91], [97, 91], [95, 95], [0, 0]]],
  })) {
    const area = rings.reduce((s, r) => s + size(r), 0), got = fill(rings.map(path)).reduce((s, t) => s + Math.abs(size(t)), 0);
    assert.ok(Math.abs(got - area) < 0.01 * Math.abs(area), `${name}: ${got} of ${area}`);
  }
});

test("a fill across two map squares is drawn once in each; one off the terrain's window lies on its carried-on edge", () => {
  const ds = read(encode([...squares(soup([[200, 10, 300, 20], -0.1, RED]), hill).values()], GRID, false), hill.y);
  assert.equal(ds.length, 2);
  assert.ok(Math.abs(areas(ds, GRID)[0] - 1000) < 0.1);
});

test("paint: the last on top comes first; what stands upright keeps its heights by corner", () => {
  const paint = laid(soup([[1, 1, 3, 2], 0.01, RED], [[1, 1, 3, 2], 0.01, BLUE]), terrain(), false), [d] = read(encode([...paint.values()], THIN, false), () => 0);
  assert.equal(d.pos.length / 3, 8);
  assert.equal(d.index.length, 12); // each a rectangle again, as two triangles
  assert.deepEqual([...d.col.slice(0, 3)], [0, 0, 255]);
  const wall = { fillPos: [1, 0, 1, 2, 0, 1, 2, 1.5, 1], fillCol: Array(3).fill(RED).flat() }, [w] = read(encode([...laid(wall, hill, true).values()], THIN, true), hill.y);
  assert.deepEqual([1, 4, 7].map((i) => Math.round((w.y + w.pos[i] * RISE) * 100) / 100), [0, 0, 1.5]);
});
