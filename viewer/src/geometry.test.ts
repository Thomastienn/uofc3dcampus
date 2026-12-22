import assert from "node:assert/strict";
import { test } from "node:test";
import { packNormals, quantize, rings, triangulate, wallQuads } from "./geometry.ts";

const area = (tris: [number, number][][]) =>
  tris.reduce((s, [a, b, c]) => s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, 0);

test("rings splits subpaths and closes on Z", () => {
  const r = rings([["M", 0, 0], ["L", 10, 0], ["L", 10, 10], ["Z"], ["M", 20, 20], ["L", 30, 20]]);
  assert.deepEqual(r, [[[0, 0], [10, 0], [10, 10], [0, 0]], [[20, 20], [30, 20]]]);
});

test("rings samples curves ending at the control end point", () => {
  const [r] = rings([["M", 0, 0], ["C", 0, 10, 10, 10, 10, 0]]);
  assert.deepEqual(r.at(-1), [10, 0]);
  assert.ok(r.length > 3);
});

test("triangulate cuts nested ring as hole, keeps island inside hole", () => {
  const sq = (s: number, o = 0): [number, number][] => [[o, o], [o + s, o], [o + s, o + s], [o, o + s], [o, o]];
  assert.equal(area(triangulate([sq(10)])), 100);
  assert.equal(area(triangulate([sq(10), sq(4, 3)])), 84);
  assert.equal(area(triangulate([sq(10), sq(4, 3), sq(2, 4)])), 88);
});

test("wallQuads expands one segment to two triangles spanning y0..y1", () => {
  const q = wallQuads(new Float32Array([0, 0, 2, 0, 1, 3]));
  assert.equal(q.length, 18);
  assert.deepEqual([...q.subarray(0, 9)], [0, 1, 0, 2, 1, 0, 2, 3, 0]);
  assert.deepEqual([...q.subarray(15)], [0, 3, 0]);
});

test("packNormals keeps a direction within half a degree, in 4 bytes", () => {
  const n = [1, 0, 0, 0, -1, 0, Math.SQRT1_2, 0, -Math.SQRT1_2, 0.6, 0, 0.8, Math.cos(1), 0, Math.sin(1)], q = packNormals(n);
  assert.equal(q.byteLength, (n.length / 3) * 4);
  for (let i = 0; i < n.length / 3; i++) {
    const [x, y, z] = q.subarray(i * 4), dot = x * n[i * 3] + y * n[i * 3 + 1] + z * n[i * 3 + 2];
    assert.ok(Math.acos(Math.min(1, dot / Math.hypot(x, y, z))) < Math.PI / 360);
  }
});

test("quantize round-trips within 1/32767 of each axis half-range", () => {
  const v = [-500, 0.03, 10, 300, 0.09, -40, 12.5, 0.06, 7];
  const { q, o, s } = quantize(v, [0, 1, 2]);
  v.forEach((x, i) => assert.ok(Math.abs(o[i % 3] + (s[i % 3] * q[i]) / 32767 - x) <= s[i % 3] / 32767));
});
