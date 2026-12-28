import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { fill, wall } from "./plain.ts";
import { packShapes, STEP, topsFirst, unpackShapes, type Block, type Shape } from "./shapes.ts";

/** A slab that reaches both ends of the int16 range, corners shared and out of order; a shape with nothing in it; a triangle. */
const SLAB: Shape = { pos: [32767, 0, -32767, -32767, 5, 32767, 32767, 5, 32767, -32767, 0, -32767, 1, 2, 3], tris: [2, 0, 1, 1, 0, 3] };
const NONE: Shape = { pos: [], tris: [] }, TRIANGLE: Shape = { pos: [100, 200, 300, -100, -200, -300, 0, 0, 0], tris: [0, 1, 2] };
const unpacked = (shapes: Shape[]) => {
  const { counts, bytes } = packShapes(shapes);
  return unpackShapes(counts, bytes);
};
const asked = ({ pos, tris }: Shape) => tris.map((i) => pos.slice(3 * i, 3 * i + 3));
const steps = (v: number) => Math.round(v / STEP);
/** Shape i of a block, corner for corner. */
const shape = ({ pos, index, ranges }: Block, i: number) => [...index.subarray(ranges[4 * i + 2], ranges[4 * i + 2] + ranges[4 * i + 3])].map((c) => [...pos.subarray(3 * c, 3 * c + 3)].map(steps));

test("the shapes come back corner for corner, a step across the whole range too, walls in one block and concrete in the other", () => {
  const [walls, feet] = unpacked([SLAB, NONE, TRIANGLE, SLAB]);
  assert.deepEqual([shape(walls, 0), shape(walls, 1)], [asked(SLAB), asked(TRIANGLE)]);
  assert.deepEqual([shape(feet, 0), shape(feet, 1)], [[], asked(SLAB)]);
  assert.deepEqual([...walls.ranges], [0, 4, 0, 6, 4, 3, 6, 3]); // the corner no triangle uses is left out
  const mm = (v: number) => Math.round(v * 1000) / 1000;
  assert.deepEqual([...walls.bounds.subarray(7)].map(mm), [-2, -4, -6, 2, 4, 6, mm(Math.hypot(2, 4, 6))]);
});

test("a batch filled with a block is the one three makes of its shapes", () => {
  const [block] = unpacked([SLAB, NONE, TRIANGLE, NONE]), corners = block.pos.length / 3, make = () => new THREE.BatchedMesh(2, corners, block.index.length, wall);
  const filled = make(), added = make();
  fill(filled, block);
  for (let i = 0; i < 2; i++) {
    const [first, n, start, count] = block.ranges.subarray(4 * i);
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(block.pos.slice(3 * first, 3 * (first + n)), 3)).setIndex([...block.index.subarray(start, start + count)].map((c) => c - first));
    g.computeBoundingBox(), g.computeBoundingSphere();
    added.addGeometry(g);
  }
  for (const b of [filled, added]) for (let i = 0; i < 2; i++) b.addInstance(i);
  const plain = (o: object) => JSON.parse(JSON.stringify(o, (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v)));
  const notes = (b: THREE.BatchedMesh) => plain(Object.fromEntries(["_geometryInfo", "_geometryCount", "_nextVertexStart", "_nextIndexStart", "_geometryInitialized"].map((k) => [k, (b as unknown as Record<string, unknown>)[k]])));
  assert.deepEqual(notes(filled), notes(added));
  assert.deepEqual([...filled.geometry.attributes.position.array], [...added.geometry.attributes.position.array]);
  assert.deepEqual([...filled.geometry.index!.array], [...added.geometry.index!.array]);
  assert.throws(() => filled.addGeometry(added.geometry), /exceeds/, "it knows it is full");
});

test("the triangles that face up go first, each shape's own, and the rest stay", () => {
  // a wall, a floor seen from below, a roof
  const HOUSE: Shape = { pos: [0, 0, 0, 100, 0, 0, 100, 100, 0, 0, 0, 100, 0, 100, 0, 0, 100, 100], tris: [0, 1, 2, 0, 1, 3, 4, 5, 2] };
  const [walls] = unpacked([HOUSE, NONE, HOUSE, NONE]), was = [shape(walls, 0), shape(walls, 1)], { tops } = topsFirst(walls);
  assert.deepEqual([...tops!], [3, 3]);
  assert.deepEqual([shape(walls, 0), shape(walls, 1)], was.map((s) => [...s.slice(6), ...s.slice(0, 6)]));
});
