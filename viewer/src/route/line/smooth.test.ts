import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavNode } from "../../../../schema/floorplan.ts";
import { clear, smooth } from "./smooth.ts";

const node = (id: string, x: number, z: number, kind: NavNode["kind"] = "corridor", floorId = "B/F1"): NavNode => ({ id, floorId, point: [x, z], kind });
/** Walls as world segments [ax, az, bx, bz, ...]. */
const walls = (...segs: number[][]) => Float32Array.from(segs.flat());
/** Is every leg of the path clear of the walls (crossing allowed only at openings)? */
const legal = (path: NavNode[], w: Float32Array) => path.every((n, i) => !i || clear(path[i - 1].point, n.point, w, path[i - 1].kind === "door", n.kind === "door"));

// corridor 0..20 x 0..3
const corridor = walls([0, 0, 20, 0], [0, 3, 20, 3]);

test("pulls a zigzag down a straight corridor to its two ends", () => {
  const zig = [0, 2, 4, 6, 8, 10].map((x, i) => node(`n${i}`, x * 2, i % 2 ? 1 : 2));
  const out = smooth(zig, () => corridor);
  assert.deepEqual(out.map((n) => n.id), ["n0", "n5"]);
});

test("keeps an L corridor's corner off its inner wall, rounding only what clears", () => {
  // L: along z 0..3 to x 20, then up x 17..20 to z 20; inner corner at (17, 3)
  const w = walls([0, 0, 20, 0], [20, 0, 20, 20], [0, 3, 17, 3], [17, 3, 17, 20]);
  const path = [node("a", 1, 1.5), node("b", 8, 1.6), node("c", 18.5, 1.5), node("d", 18.4, 10), node("e", 18.5, 19)];
  const out = smooth(path, () => w);
  assert.ok(legal(out, w));
  assert.equal(out[0].id, "a");
  assert.equal(out[out.length - 1].id, "e");
  assert.ok(!out.some((n) => n.id === "b" || n.id === "d")); // straight legs pulled
  assert.ok(out.some((n) => n.id.startsWith("c"))); // the corner stays
});

test("goes through a door, never through the wall beside it", () => {
  // two rooms split by a wall at x 10 with a 1 m door at z 4.5..5.5
  const w = walls([10, 0, 10, 4.5], [10, 5.5, 10, 10], [0, 0, 20, 0], [0, 10, 20, 10], [0, 0, 0, 10], [20, 0, 20, 10]);
  const path = [node("r1", 5, 2, "space"), node("x", 8, 4), node("door", 10, 5, "door"), node("y", 12, 6), node("r2", 15, 8, "space")];
  const out = smooth(path, () => w);
  assert.ok(out.map((n) => n.id).includes("door"));
  assert.ok(legal(out, w));
  assert.deepEqual(out.map((n) => n.id).filter((id) => !id.includes("~")), ["r1", "door", "r2"]);
});

test("leaves a floor without walls, and each floor change, as the graph has it", () => {
  const path = [node("a", 0, 0), node("b", 1, 1), node("c", 2, 0), node("s", 3, 0, "stair"), node("t", 3, 0, "stair", "B/F2"), node("u", 5, 1, "corridor", "B/F2")];
  assert.deepEqual(smooth(path, () => undefined), path);
});
