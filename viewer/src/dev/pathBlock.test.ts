import assert from "node:assert/strict";
import { test } from "node:test";
import { edgeClass, pathHits, segTri, wayClass } from "./pathBlock.ts";

// a triangle in the plane x = 0 covering y 0-4, z -2..2 near the middle
const tri = [0, 0, -2, 0, 0, 2, 0, 4, 0];

test("segTri gives where a segment crosses a triangle, null if it misses, stops short or runs parallel", () => {
  assert.equal(segTri([-1, 1, 0], [3, 1, 0], tri), 0.25);
  assert.equal(segTri([-1, 3.5, 1.5], [1, 3.5, 1.5], tri), null); // beside the apex
  assert.equal(segTri([-2, 1, 0], [-1, 1, 0], tri), null); // ends before the plane
  assert.equal(segTri([0, 1, -1], [0, 1, 1], tri), null); // in the plane
  assert.equal(segTri([-1, 1, 0], [1, 1, 0], [7, ...tri], 1), 0.5); // offset o reads tris[1..9]
});

test("wayClass: indoor, then bridge, then passage, then steps, else plain; edgeClass takes the first of its ways", () => {
  assert.equal(wayClass({ highway: "footway", indoor: "yes", bridge: "yes" }), "indoor");
  assert.equal(wayClass({ highway: "footway", layer: "1" }), "bridge/elevated");
  assert.equal(wayClass({ highway: "footway", bridge: "no", tunnel: "building_passage" }), "passage/covered");
  assert.equal(wayClass({ highway: "footway", covered: "yes" }), "passage/covered");
  assert.equal(wayClass({ highway: "steps" }), "steps");
  assert.equal(wayClass({ highway: "footway", indoor: "no" }), "plain");
  assert.equal(edgeClass([{ highway: "steps" }, { highway: "footway", bridge: "yes" }]), "bridge/elevated");
  assert.equal(edgeClass([]), "unclassified");
});

// a wall at x = 5 from z -2 to 2, y from the ground (0) to `top`, as two triangles
const wall = (top: number) => [5, 0, -2, 5, 0, 2, 5, top, 2, 5, 0, -2, 5, top, 2, 5, top, -2];
const flat = () => 0, edge = { from: "a", to: "b", a: [0, 0] as [number, number], b: [10, 0] as [number, number] };

test("pathHits finds a walkway through a wall once per model, at the lowest height it hits", () => {
  const hits = pathHits(wall(3), ["W", "W"], [edge], flat);
  assert.deepEqual(hits, [{ from: "a", to: "b", code: "W", at: [5, 0], h: 1 }]);
});

test("pathHits misses a wall lower than knee height, a deck overhead and an edge beside the wall", () => {
  assert.deepEqual(pathHits(wall(0.5), ["W", "W"], [edge], flat), []);
  const deck = [0, 3, -2, 10, 3, -2, 10, 3, 2, 0, 3, -2, 10, 3, 2, 0, 3, 2]; // 3 m up: over a 2 m head
  assert.deepEqual(pathHits(deck, ["D", "D"], [edge], flat), []);
  assert.deepEqual(pathHits(wall(3), ["W", "W"], [{ ...edge, a: [0, 5], b: [10, 5] }], flat), []);
});

test("pathHits follows the ground: a fence on a 2 m rise blocks a path that climbs to it, not one that stays low", () => {
  const fence = wall(0.7).map((v, i) => (i % 3 === 1 ? v + 2.8 : v)); // y 2.8-3.5
  assert.deepEqual(pathHits(fence, ["F", "F"], [edge], flat), []); // knee 1, head 2: under it
  assert.deepEqual(pathHits(fence, ["F", "F"], [edge], (x) => (x >= 4 ? 2 : 0)).map((h) => h.h), [1]); // knee at 3
});

test("pathHits runs a bridge-deck edge straight between its node heights, over a wall below the deck", () => {
  const low = wall(4); // y 0-4 under a deck at 6
  assert.deepEqual(pathHits(low, ["W", "W"], [{ ...edge, ya: 6, yb: 6 }], flat), []);
  assert.deepEqual(pathHits(low, ["W", "W"], [{ ...edge, yb: 6 }], flat).map((h) => h.h), [1]); // ramp: 3 at the wall, knee 4
});
