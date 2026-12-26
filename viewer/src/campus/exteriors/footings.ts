// The concrete under the exterior models' walls (bake/feet.ts writes data/bin/feet.bin): the lawn lies a little under the ground
// floors, so a wall drawn from the floor up hung over it. Each building's strips join its model and show with it.
import * as THREE from "three";
import { readBin } from "../../bin.ts";

/** codes: building code and its number of strips, in file order; then per strip int16 centimetres in the model's frame:
 *  foot a and b (x, y, z each) and the y the strip goes down to. */
export interface Feet { codes: [string, number][] }
export const STRIP = 7;

const concrete = new THREE.MeshStandardMaterial({ name: "footing", color: 0x8c8a85, roughness: 0.95, side: THREE.DoubleSide });

/** One building's strips as two triangles each. */
export function footingMesh(s: Int16Array) {
  const n = s.length / STRIP, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), index = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const [ax, ay, az, bx, by, bz, low] = Array.from(s.subarray(i * STRIP, (i + 1) * STRIP), (v) => v / 100);
    pos.set([ax, ay, az, bx, by, bz, bx, low, bz, ax, low, az], i * 12);
    const l = Math.hypot(bx - ax, bz - az) || 1;
    for (let k = 0; k < 4; k++) nor.set([(az - bz) / l, 0, (bx - ax) / l], i * 12 + k * 3);
    index.set([0, 1, 2, 0, 2, 3].map((v) => v + i * 4), i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  const m = new THREE.Mesh(g, concrete);
  m.name = "footing";
  return m;
}

/** A building's footing by code, or undefined; none at all without the file. */
export async function readFootings(): Promise<(code: string) => THREE.Mesh | undefined> {
  const { buf, head, body } = await readBin<Feet>("/bin/feet.bin");
  const all = new Map<string, Int16Array>();
  let at = body;
  for (const [code, n] of head.codes) all.set(code, new Int16Array(buf, at, n * STRIP)), (at += n * STRIP * 2);
  return (code) => all.has(code) ? footingMesh(all.get(code)!) : undefined;
}
