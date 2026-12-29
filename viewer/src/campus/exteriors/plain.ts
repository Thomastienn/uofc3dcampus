// The plain city: every exterior model's low tier as one white shape and the concrete under its walls, all in one file (shapes.ts), drawn
// at Very low in place of 131 .glb files with textures it would not show, and at every level until those are in.
import * as THREE from "three";
import { drawnFlat } from "../../camera/flat.ts";
import { fragDecl } from "../../life/glsl.ts";
import { patch } from "../../life/hooks.ts";
import type { Block } from "./shapes";

// lit like the textured models with their textures off were; the shadow side of a wall is the light from the ground.
// Without normals: they shade each triangle flat.
export const wall = new THREE.MeshLambertMaterial({ name: "plain", flatShading: true });
export const concrete = new THREE.MeshLambertMaterial({ name: "footing", color: 0x8c8a85, flatShading: true });
// on the flat 2D map every face is lit as a level roof is: one even colour, a tint or a map mode's colour too
patch(wall, "flat", (s) => {
  s.uniforms.cfFlat = drawnFlat;
  fragDecl(s, "uniform bool cfFlat;");
  s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif (cfFlat) normal = viewMatrix[1].xyz;");
});

/** What BatchedMesh notes of its shapes (recheck on a three upgrade; plain.test.ts compares with addGeometry's). */
interface Internals { _geometryInfo: object[]; _geometryCount: number; _nextVertexStart: number; _nextIndexStart: number; _geometryInitialized: boolean }

/** Gives an empty batch a block as it is: its shape i is geometry i. addGeometry copies shapes one by one, which took a phone 0.1 s of the start. */
export function fill(batch: THREE.BatchedMesh, { pos, index, ranges, bounds }: Block) {
  const b = batch as unknown as Internals;
  batch.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3)).setIndex(new THREE.BufferAttribute(index, 1));
  for (let i = 0; i < ranges.length / 4; i++) {
    const [vertexStart, vertexCount, start, count] = ranges.subarray(4 * i), [ax, ay, az, bx, by, bz, r] = bounds.subarray(7 * i);
    const boundingBox = new THREE.Box3(new THREE.Vector3(ax, ay, az), new THREE.Vector3(bx, by, bz)), boundingSphere = new THREE.Sphere(boundingBox.getCenter(new THREE.Vector3()), r);
    b._geometryInfo.push({ vertexStart, vertexCount, reservedVertexCount: vertexCount, indexStart: start, indexCount: count, reservedIndexCount: count, start, count, boundingBox, boundingSphere, active: true });
  }
  Object.assign(b, { _geometryCount: b._geometryInfo.length, _nextVertexStart: pos.length / 3, _nextIndexStart: index.length, _geometryInitialized: true });
}
