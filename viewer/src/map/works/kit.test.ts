import assert from "node:assert/strict";
import { test } from "node:test";
import { inside } from "../../geometry.ts";
import { gridOf, gridReader } from "./built.ts";
import { clip } from "./draw.ts";
import { kit, sitesOf } from "./kit.ts";

type P = [number, number];
const box = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]];
const nothing = () => false;
const kinds = (k: { pieces: { kind: string }[] }) => new Set(k.pieces.map((p) => p.kind));

test("an area nobody drew by hand gets a site: all of it inside, clear of the building in it and of the gate, the same each time", () => {
  const ring = box(0, 0, 90, 60), house = box(20, 25, 60, 50), built = (x: number, z: number) => inside([x, z], house);
  const k = kit(ring, built);
  assert.ok(k.pieces.length >= 6);
  for (const p of k.pieces) assert.ok(inside([p.x, p.z], ring) && !built(p.x, p.z) && Math.hypot(p.x - k.gate.at[0], p.z - k.gate.at[1]) > k.gate.r, p.kind);
  assert.ok(kinds(k).has("boom_lift") && !kinds(k).has("tower_crane")); // a building there: it is being finished, not started
  assert.deepEqual(kit(ring, built), k);
});

test("a frame and its crane go up only where there is room for one; a small area still gets its yard", () => {
  const big = kinds(kit(box(0, 0, 150, 120), nothing)), small = kinds(kit(box(0, 0, 30, 25), nothing));
  assert.ok(big.has("frame_bay") && big.has("tower_crane") && big.has("excavator"));
  assert.ok(!small.has("frame_bay") && !small.has("tower_crane") && small.has("site_trailer"));
});

test("no two pieces stand in each other", () => {
  const { pieces } = kit(box(0, 0, 150, 120), nothing), on = pieces.filter((p) => p.y === 0);
  for (const [i, a] of on.entries()) for (const b of on.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1, `${a.kind} and ${b.kind}`);
});

test("where the bare ground of an area is known, all stands on it; a sliver or an area full of buildings gets no piece and does not fail", () => {
  const ring = box(0, 0, 100, 100), bare = [box(50, 0, 100, 100)], [site, other] = sitesOf([{ ring }, { ring: box(200, 0, 260, 60) }], nothing, bare);
  assert.deepEqual([site.known, other.known], [true, false]);
  assert.ok(site.pieces.length && site.pieces.every((p) => p.x > 50));
  assert.deepEqual([kit(box(0, 0, 100, 1), nothing).pieces, kit(ring, () => true).pieces], [[], []]);
});

test("the building grid says where buildings stand to a cell", () => {
  const built = gridReader(gridOf([box(100, 100, 140, 120)], [[0, 0, 20, 0, 0, 20]]));
  assert.deepEqual([[120, 110], [5, 5], [150, 110], [15, 15], [5000, 0]].map(([x, z]) => built(x, z)), [true, true, false, false, false]);
});

test("the earth's squares together cover the area once", () => {
  const ring: P[] = [[1, 1], [21, 3], [17, 19], [2, 14], [1, 1]], size = (r: number[][]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  let sum = 0;
  for (let x = 0; x < 24; x += 4) for (let z = 0; z < 24; z += 4) { const c = clip(ring, x, z); if (c.length > 2) sum += size(c); }
  assert.ok(Math.abs(sum - size(ring.slice(1))) < 1e-6);
});
