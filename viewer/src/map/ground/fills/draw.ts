// Draws the map's fills and what stands upright on them (data/bin/ground*.bin), a mesh per map square.
import * as THREE from "three";
import { readBin } from "../../../bin";
import { mats, release } from "../../../mesh";
import { decode, RISE, type Drawn } from "./code";

type File = Parameters<typeof decode>[0];

function mesh({ x, y, z, pos, col, index }: Drawn, grid: number, upright: boolean) {
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3, true)).setAttribute("color", new THREE.BufferAttribute(col, 3, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere(); // positions are gone after upload
  for (const a of [g.attributes.position, g.attributes.color, g.index!]) (a as THREE.BufferAttribute).onUpload(release);
  const o = new THREE.Mesh(g, upright ? mats.upright : mats.ground);
  o.name = upright ? "upright" : "fill";
  o.castShadow = upright;
  o.receiveShadow = true;
  o.position.set(x, y, z);
  o.scale.set(grid * 32767, RISE * 32767, grid * 32767);
  o.updateMatrix(), (o.matrixAutoUpdate = false); // never moves
  return o;
}

/** One file's meshes on the ground y, a mesh a map square. */
export async function readGround(file: Promise<Response>, y: (x: number, z: number) => number) {
  const got = await readBin<File["head"]>(file), { grid, looks } = got.head;
  return decode(got, y).map((d) => mesh(d, grid, looks[0].length === 3));
}
