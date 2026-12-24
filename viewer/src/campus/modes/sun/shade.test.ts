import assert from "node:assert/strict";
import { test } from "node:test";
import { sunAt } from "../../../life/clock.ts";
import { light } from "./day.ts";
import { crown, field, halved, highest, lit, raise, roofed, sweep, wholeDay, type Field, type Sun } from "./shade.ts";

const N = 120, CELL = 1.5;
const flat = () => field(N, N, CELL, () => 0);
/** The sun e degrees up at a bearing, clockwise from north. */
const sun = (e: number, bearing: number): Sun => {
  const r = Math.PI / 180, c = Math.cos(e * r);
  return { x: Math.sin(bearing * r) * c, y: Math.sin(e * r), z: -Math.cos(bearing * r) * c };
};
/** A block `tall` m over cells x0..x1, z0..z1. */
const block = (f: Field, x0: number, z0: number, x1: number, z1: number, tall: number) => {
  raise(f, x0, z0, x1, z0, x1, z1, tall, tall, tall), raise(f, x0, z0, x1, z1, x0, z1, tall, tall, tall);
  f.tops.set(f.roofs);
};
const swept = (f: Field, s: Sun) => { const o = new Uint8Array(f.w * f.h); sweep(f, s, o); return o; };
/** Metres of shade from cell x, z on, in steps of dx, dz. */
const shade = (o: Uint8Array, x: number, z: number, dx: number, dz: number) => {
  let sum = 0;
  for (; x >= 0 && x < N && z >= 0 && z < N; x += dx, z += dz) sum += 1 - o[z * N + x] / 255;
  return sum * CELL * Math.hypot(dx, dz);
};

test("a block throws a shadow of its height over the tangent of the sun's elevation, away from the sun", () => {
  const f = flat();
  block(f, 50, 50, 60, 60, 20);
  for (const e of [20, 30, 45, 60]) {
    const long = 20 / Math.tan((e * Math.PI) / 180);
    // sun in the south: the shadow lies north (z falls), none to the other three sides
    const south = swept(f, sun(e, 180));
    assert.ok(Math.abs(shade(south, 55, 49, 0, -1) - long) < 1, `${e} degrees: ${shade(south, 55, 49, 0, -1)} for ${long}`);
    for (const [x, z, dx, dz] of [[55, 61, 0, 1], [48, 55, -1, 0], [62, 55, 1, 0]]) assert.equal(shade(south, x, z, dx, dz), 0);
    assert.ok(Math.abs(shade(swept(f, sun(e, 90)), 49, 55, -1, 0) - long) < 1, "sun in the east: to the west");
    // from the north-east corner, away from a sun in the south-west
    const diagonal = shade(swept(f, sun(e, 225)), 60, 49, 1, -1);
    assert.ok(Math.abs(diagonal - long) < 2 * CELL, `${diagonal} for ${long}`);
  }
});

test("no sun reaches the ground at night, on open land all of it by day", () => {
  const f = flat();
  assert.ok(swept(f, sun(-1, 100)).every((v) => v === 0));
  assert.ok(swept(f, sun(0, 100)).every((v) => v === 0));
  assert.ok(swept(f, sun(5, 100)).every((v) => v === 255));
  assert.equal(lit(f, 0, sun(-5, 0)), false);
});

test("both ends of the slider, sunrise and sunset, show the same map: no sun on the ground yet, or any more", () => {
  const f = flat();
  block(f, 50, 50, 60, 60, 20);
  for (const day of ["2026-06-21", "2026-12-21", "2026-12-23"]) {
    const { rise, set } = light(day);
    assert.deepEqual(swept(f, sunAt(new Date(rise))), swept(f, sunAt(new Date(set))));
    assert.ok(swept(f, sunAt(new Date((rise + set) / 2))).some((v) => v === 255));
  }
});

test("one cell's answer is the sweep's, at any bearing, on hills with buildings and trees", () => {
  const f = field(N, N, CELL, (x, z) => 6 * Math.sin(x / 9) + 4 * Math.cos(z / 13));
  block(f, 20, 30, 34, 41, 25), block(f, 70, 80, 75, 100, 12);
  crown(f, 90.3, 20.7, 12, 4, false), crown(f, 40.2, 90.1, 15, 3, true);
  const max = highest(f);
  for (let b = 3; b < 360; b += 29) for (const e of [4, 25, 60]) {
    const s = sun(e, b), o = swept(f, s);
    for (let i = 0; i < o.length; i += 7) if (o[i] < 126 || o[i] > 129) assert.equal(lit(f, i, s, max), o[i] > 127, `cell ${i}, bearing ${b}, ${e} up`);
  }
});

test("a hill shades what is behind it; a slope is not in its own unevenness' shade", () => {
  const ridge = field(N, N, CELL, (x) => Math.max(0, 15 - Math.abs(x - 60)));
  const o = swept(ridge, sun(10, 270)); // low in the west: the east foot is dark, the west side lit
  assert.ok(o[60 * N + 78] === 0 && o[60 * N + 50] === 255);
  const slope = field(N, N, CELL, (_, z) => 0.08 * z * CELL);
  assert.ok(swept(slope, sun(2, 80)).every((v) => v === 255));
});

test("a tree shades as high as it is; a roof is known from a tree", () => {
  const f = flat();
  crown(f, 60.5, 60.5, 12, 3, false);
  const len = shade(swept(f, sun(30, 180)), 60, 60, 0, -1);
  assert.ok(Math.abs(len - 12 / Math.tan(Math.PI / 6)) < 3 + CELL, `${len}`);
  block(f, 10, 10, 20, 20, 5);
  assert.deepEqual([roofed(f, 15 * N + 15), roofed(f, 60 * N + 60)], [true, false]);
});

test("a whole day adds up: open ground has all of it, the north foot of a tall block in winter none", () => {
  const f = flat(), { rise, set } = light("2026-12-21"), n = 32;
  block(f, 30, 50, 90, 60, 40);
  const steps = wholeDay(f, n, (k) => sunAt(new Date(rise + ((k + 0.5) * (set - rise)) / n)));
  let r = steps.next();
  while (!r.done) r = steps.next();
  assert.ok(r.value[110 * N + 60] > 0.9 * 255 * n);
  assert.equal(r.value[48 * N + 60], 0);
});

test("in cells twice as wide the shadow is the same length, to a cell", () => {
  const f = flat();
  block(f, 50, 50, 60, 60, 20);
  const q = halved(f), o = swept(q, sun(30, 180));
  let long = 0;
  for (let z = 24; z >= 0; z--) long += (1 - o[z * q.w + 27] / 255) * q.cell;
  assert.ok(Math.abs(long - 20 / Math.tan(Math.PI / 6)) < q.cell, `${long}`);
});

test("a sweep of the campus grid fits in a frame or two", () => {
  const f = field(1200, 1600, CELL, (x, z) => x / 90 + z / 200), o = new Uint8Array(1200 * 1600), t = performance.now();
  for (let k = 0; k < 10; k++) sweep(f, sun(20 + k, 100 + 13 * k), o);
  const ms = (performance.now() - t) / 10;
  console.log(`# ${ms.toFixed(1)} ms a sweep`);
  assert.ok(ms < 200, `${ms} ms`); // loose: CI machines are slow
});
