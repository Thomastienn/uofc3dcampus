// Draws the map's fills and what stands upright on them (first/unpack.ts), a mesh per map square.
import * as THREE from "three";
import type { Fills } from "../../../first/unpack";
import { mats, release } from "../../../mesh";
import { RISE } from "./code";
import { waterIn } from "./water";

/** One file's meshes. */
export const meshes = ({ squares, grid, upright }: Fills) => squares.map(({ x, y, z, pos, col, index, ball: [cx, cy, cz, r] }) => {
  // int16 and uint8, the mesh's scale restores metres
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3, true)).setAttribute("color", new THREE.BufferAttribute(col, 3, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  for (const a of [g.attributes.position, g.attributes.color, g.index!]) (a as THREE.BufferAttribute).onUpload(release);
  const o = new THREE.Mesh(g, upright ? mats.upright : mats.ground);
  o.name = upright ? "upright" : "fill";
  if (!upright) o.userData.water = waterIn(pos, col);
  o.castShadow = upright;
  o.receiveShadow = true;
  o.position.set(x, y, z);
  o.scale.set(grid * 32767, RISE * 32767, grid * 32767);
  // in the mesh's own units, whose radius grows by the largest scale when drawn
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz).divide(o.scale), r / Math.max(o.scale.x, o.scale.y));
  o.updateMatrix(), (o.matrixAutoUpdate = false); // never moves
  return o;
});
