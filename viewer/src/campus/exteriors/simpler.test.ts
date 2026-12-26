import assert from "node:assert/strict";
import { test } from "node:test";
import { STEP, type Shape } from "./shapes.ts";
import { chained, lighter, welded } from "./simpler.ts";

type P = [x: number, y: number, z: number];
/** A flat panel, its corners counterclockwise as seen from the side it shows, in metres. */
const panel = (...corners: P[]) => ({ pos: corners.flat(), tris: [0, 1, 2, 0, 2, 3] });
/** A box without a floor from corner a to the far one b, a panel per side. */
const box = ([x, y, z]: P, [X, Y, Z]: P) => [
  panel([x, Y, z], [x, Y, Z], [X, Y, Z], [X, Y, z]), panel([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]), panel([X, y, z], [x, y, z], [x, Y, z], [X, Y, z]),
  panel([X, y, Z], [X, y, z], [X, Y, z], [X, Y, Z]), panel([x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z]),
];
/** m² by the way it looks. */
function area({ pos, tris }: Shape) {
  const out: Record<string, number> = {};
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = tris.slice(i, i + 3).map((k) => pos.slice(3 * k, 3 * k + 3).map((v) => v * STEP)), u = b.map((v, d) => v - a[d]), w = c.map((v, d) => v - a[d]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n), way = n.map((v) => Math.round(v / l) + 0).join();
    out[way] = Math.round(((out[way] ?? 0) + l / 2) * 100) / 100;
  }
  return out;
}
const places = ({ pos, tris }: Shape) => [...new Set(tris.map((k) => pos.slice(3 * k, 3 * k + 3).join()))].sort();

test("a flat wall loses the seams between its panels, whatever their materials, and no surface", () => {
  const wall = lighter(Array.from({ length: 10 }, (_, i) => panel([i, 0, 0], [i + 1, 0, 0], [i + 1, 3, 0], [i, 3, 0])));
  assert.equal(wall.tris.length / 3, 2);
  assert.deepEqual(area(wall), { "0,0,1": 30 });
});

test("a roof without thickness, or as thick as a step, keeps both its sides", () => {
  const up: P[] = [[0, 3, 0], [0, 3, 2], [7, 3, 2], [7, 3, 0]], down = [...up].reverse();
  assert.deepEqual(area(lighter([panel(...up), panel(...down)])), { "0,1,0": 14, "0,-1,0": 14 });
  const thin = area(lighter([...box([0, 3, 0], [7, 3 + STEP, 2]), panel(...down)]));
  assert.deepEqual([thin["0,1,0"], thin["0,-1,0"]], [14, 14]);
});

test("the corners of small parts far from each other stay where they are", () => {
  const signs = [[-560, -300], [-412, 158], [3, 296], [313, -317], [560, 300]].flatMap(([x, z]) => box([x, -2.58, z], [x + 0.22, 0, z + 0.86]));
  assert.deepEqual(places(lighter(signs)), places(welded(signs)));
});

test("corners at one place are one, a triangle without surface is left out, a model too long for the file is refused", () => {
  const { pos, tris } = welded([panel([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]), panel([1, 0, 0], [1.004, 0, 0], [1, 1, 0], [1, 1, 0])]);
  assert.deepEqual([pos.length / 3, tris.length / 3], [4, 2]);
  assert.throws(() => welded([panel([0, 0, 0], [700, 0, 0], [700, 1, 0], [0, 1, 0])]), /int16/);
});

test("chained: the same triangles, each at the ones just before it", () => {
  const strip = Array.from({ length: 60 }, (_, i) => (i % 2 ? [i + 1, i, i + 2] : [i, i + 1, i + 2])), mixed = strip.map((_, i) => strip[(i * 37) % 60]); // 37 and 60 share no factor
  const { tris } = chained({ pos: [], tris: mixed.flat() }), out = Array.from({ length: 60 }, (_, i) => tris.slice(3 * i, 3 * i + 3));
  assert.deepEqual(out.map(String).sort(), strip.map(String).sort());
  const apart = out.filter((t, i) => i && !out.slice(Math.max(0, i - 4), i).flat().some((v) => t.includes(v)));
  assert.ok(apart.length < 2, `${apart.length} start anew`);
});
