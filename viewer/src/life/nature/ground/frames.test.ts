import assert from "node:assert/strict";
import { test } from "node:test";
import { atOnce } from "../../../paced.ts";
import { AREA, FAR, type Frames, frames, ROAD } from "./frames.ts";
import type { Laid } from "./laid.ts";

const lay = (l: Partial<Laid>) => atOnce(frames({ strips: [], squares: [], roads: [], lots: [], ...l }))!;
const snorm = (v: number) => (((v << 16) >> 16) / 32767) * FAR;
/** Who has x, z and where on its slabs that is, as claims.ts reads it. */
function at(f: Frames, x: number, z: number, kind = 0) {
  const i = Math.floor(x - f.x0), j = Math.floor(z - f.z0), bits = new Float32Array(f.data.buffer), base = 4 * f.cols * f.rows;
  if (i < 0 || j < 0 || i >= 2 * f.cols || j >= 2 * f.rows) return undefined;
  const v = f.data[4 * ((j >> 1) * f.cols + (i >> 1)) + (i & 1) + 2 * (j & 1)], n = v & 15, list = v >>> 4;
  let got: { u: number; v: number; run: number; c: number } | undefined;
  for (let k = 0; k < n; k++) {
    const l = n === 1 ? [list, 0, 0] : [...f.data.subarray(base + 4 * (list + k), base + 4 * (list + k) + 3)], o = base + 16 * l[0];
    const [ax, az, b, cx, cz, d, qx, qz, r, half, u0, u1] = bits.subarray(o, o + 12), [flags, c, , run] = f.data.subarray(o + 12, o + 16);
    if ((flags & ROAD) !== kind) continue;
    const u = (ax * x + az * z + b) / (cx * x + cz * z + d), w = qx * x + qz * z + r;
    got = { u, v: w, run, c };
    if (flags & AREA) {
      const s = [snorm(l[1]), snorm(l[1] >>> 16), snorm(l[2]), snorm(l[2] >>> 16)], p = x - f.x0 - i, q = z - f.z0 - j;
      if (n === 1 || (s[0] * (1 - p) + s[1] * p) * (1 - q) + (s[2] * (1 - p) + s[3] * p) * q > 0) return got;
    } else if (w >= -1e-3 && w <= half + 1e-3 && u >= u0 - 1e-3 && u <= u1 + 1e-3) return got;
  }
  return got;
}
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 2e-3, `${a} is not ${b}`);
const PALE = 0xf7f5f0;

test("frames: whole slabs along a path from its start to its end, and across it from edge to edge", () => {
  const f = lay({ strips: [{ w: 3, c: PALE, pts: [100, 50, 130, 90] }] }); // 50 m long, along (0.6, 0.8)
  const start = at(f, 100, 50)!, end = at(f, 130, 90)!;
  near(start.u, 0), near(end.u, Math.round(50 / 1.5));
  near(start.v, 1), near(end.v, 1); // the middle of 2 slabs
  near(at(f, 115 - 0.8 * 1.49, 70 + 0.6 * 1.49)!.v, 1 + 1.49 / 1.5);
  assert.equal(at(f, 150, 50), undefined);
  assert.equal(atOnce(frames({ strips: [], squares: [], roads: [], lots: [] })), undefined);
});

test("frames: round a gentle bend each joint still crosses the whole path, as nothing jumps where its pieces meet", () => {
  const f = lay({ strips: [{ w: 3, c: PALE, pts: [0, 0, 20, 0, 40, 8] }] }), t = Math.atan2(8, 20) / 2;
  for (const y of [-1.4, -0.5, 0.7, 1.4]) {
    // either side of the corner's own line
    const p = [20 - y * Math.tan(t), y], a = at(f, p[0] - 1e-3, p[1])!, b = at(f, p[0] + 1e-3, p[1])!;
    assert.equal(a.run, b.run);
    assert.ok(Math.abs(a.u - b.u) < 0.01 && Math.abs(a.v - b.v) < 0.01, `${JSON.stringify([a, b])}`);
  }
});

test("frames: the wider path has a whole junction, both sides of it and the end of its own round cap", () => {
  const f = lay({ strips: [{ w: 2.5, c: PALE, pts: [0, 0, 60, 0] }, { w: 6, c: PALE, pts: [30, 1, 30, 40] }, { w: 2.5, c: PALE, pts: [0, 20, 60, 20] }] });
  const wide = at(f, 30, 30)!.run;
  for (const [x, z] of [[27.1, 20], [32.9, 20.9], [30, 19], [30, 0], [28, 1]]) assert.equal(at(f, x, z)!.run, wide);
  for (const [x, z] of [[26.9, 20], [33.1, 20], [20, 0]]) assert.notEqual(at(f, x, z)!.run, wide);
});

test("frames: a square has one grid along its longest edge, right up to its border, over the paths that cross it", () => {
  const c = 0xeadfcd, ring = [10, 10, 40, 10, 40, 30, 10, 30, 10, 10], hole = [20, 15, 25, 15, 25, 20, 20, 20, 20, 15];
  const f = lay({ squares: [{ c, under: 0.08, rings: [hole, ring] }], strips: [{ w: 2.5, c: PALE, pts: [0, 12, 60, 28] }] });
  const run = at(f, 11, 29)!.run;
  for (const [x, z] of [[10.1, 14], [25.5, 18.8], [39.9, 22.6], [30, 20]]) {
    const s = at(f, x, z)!;
    assert.equal(s.c, c), assert.equal(s.run, run);
    near(Math.abs(s.u - Math.round(s.u)), Math.abs((x - 10) / 1.5 - Math.round((x - 10) / 1.5)));
  }
  assert.equal(at(f, 9.4, 14.6)!.c, PALE), assert.equal(at(f, 40.6, 22.7)!.c, PALE), assert.equal(at(f, 22.5, 17.6)!.c, PALE);
});

test("frames: roads have lanes of their own, in metres, apart from the slabs beside them", () => {
  const f = lay({ roads: [{ w: 8, c: 0xbfc2c9, pts: [0, 0, 50, 0] }], strips: [{ w: 2, c: PALE, pts: [0, 5, 50, 5] }] });
  const road = at(f, 25, 1, ROAD)!;
  near(road.u, 25), near(road.v, 5);
  assert.equal(at(f, 25, 5)!.c, PALE), assert.equal(at(f, 25, 5, ROAD), undefined);
});

test("frames: a square with a far corner claims nothing of the ground between its arms", () => {
  const f = lay({ squares: [{ c: 0xeadfcd, under: 0.08, rings: [[10, 10, 40, 10, 40, 13, 13, 13, 13, 40, 10, 40, 10, 10]] }] });
  assert.ok(at(f, 11.5, 30)), assert.equal(at(f, 30, 30), undefined);
});
