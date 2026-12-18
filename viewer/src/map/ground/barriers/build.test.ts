import assert from "node:assert/strict";
import { test } from "node:test";
import type { Point } from "../../../../../schema/floorplan";
import { Batch } from "../../../geometry.ts";
import { terrain } from "../terrain.ts";
import { barriers, FENCES, metres, type Barrier, type Spot } from "./build.ts";
import { fence, hedge } from "./lines.ts";
import type { Way } from "./shapes.ts";

const flat = terrain();
const axis = (b: Batch, k: number) => b.fillPos.filter((_, i) => i % 3 === k);
const r2 = (v: number) => Math.round(v * 100) / 100;

test("a fence stands on the ground and leaves a gate where a way crosses it", () => {
  const build = (ways: Way[]) => {
    const b = new Batch({ mpp: 1, origin: [0, 0] });
    fence(b, [[0, 0], [20, 0]], 1.5, 0x808080, flat, ways);
    return b;
  };
  const whole = build([]), gated = build([[[10, -5], [10, 5], 2]]);
  assert.ok(gated.fillPos.length > 0);
  assert.ok(axis(gated, 0).every((x) => x <= 8 || x >= 12));
  assert.ok(axis(gated, 0).some((x) => x > 7.5 && x < 8)); // only as wide as the way
  assert.deepEqual([Math.min(...axis(whole, 1)), Math.max(...axis(whole, 1))].map(r2), [-0.8, 0.7]);
});

// only what the mapped barriers add: the survey's own fences are projected out of the way
const build = (lines: Barrier[], spots: Spot[] = [], ways: Way[] = []) => barriers(lines, spots, ways, flat, () => [0, 0]);
const line = (barrier: string, tags = {}, type: string | null = null): Barrier => ({ barrier, type, line: [[0, 0], [20, 0]], tags });
const top = (b: Batch) => r2(Math.max(...axis(b, 1)) + 0.8);

test("each kind of barrier stands at its tagged height, else its usual one", () => {
  assert.equal(build([]).fillPos.length, 0);
  assert.equal(top(build([line("wall")])), 1);
  assert.equal(top(build([line("wall", { height: "2.4" })])), 2.4);
  assert.equal(top(build([line("jersey_barrier")])), 0.81);
  assert.equal(top(build([line("fence", {}, "chain_link")])), 1.8);
  assert.equal(build([line("kerb")]).fillPos.length, 0);
  assert.ok(FENCES.length > 0);
});

test("no two metres of a hedge are alike", () => {
  const b = new Batch({ mpp: 1, origin: [0, 0] });
  hedge(b, [[0, 0], [40, 0]], 1.1, 1.2, flat, []);
  const crown = new Map<number, number>();
  b.fillPos.forEach((v, i) => { if (i % 3 === 1) { const x = r2(b.fillPos[i - 1]); crown.set(x, Math.max(crown.get(x) ?? -9, v)); } });
  const tops = [...crown.values()].map(r2);
  assert.ok(new Set(tops).size > tops.length * 0.5 && Math.max(...tops) - Math.min(...tops) > 0.3);
});

test("a gate fills the opening its path makes, shut when locked", () => {
  const path: Way[] = [[[10, -5], [10, 5], 1]], at: Point = [10, 0];
  const deep = (tags: Record<string, string>) => Math.max(...axis(build([line("fence")], [{ at, tags: { barrier: "gate", ...tags } }], path), 2).map(Math.abs));
  assert.ok(deep({ locked: "yes" }) < 0.2 && deep({}) > 1.5);
});

test("a height bar hangs over the road at its clearance, a bump lies across it", () => {
  const road: Way[] = [[[0, -20], [0, 20], 3]], at: Point = [0, 0];
  assert.equal(top(build([], [{ at, tags: { barrier: "height_restrictor", maxheight: "2" } }], road)), 2.2);
  const bump = build([], [{ at, tags: { traffic_calming: "bump" } }], road);
  assert.equal(top(bump), 0.07);
  assert.ok(Math.max(...axis(bump, 0)) > 2.5 && Math.max(...axis(bump, 2)) < 0.5);
  assert.equal(build([], [{ at, tags: { traffic_calming: "bump" } }]).fillPos.length, 0); // not on a road
});

test("metres reads what OSM writes", () => {
  assert.deepEqual([metres("2"), metres("2.5 m"), metres("below_default"), metres()], [2, 2.5, null, null]);
  assert.ok(Math.abs(metres("6'6\"")! - 1.98) < 0.01);
});
