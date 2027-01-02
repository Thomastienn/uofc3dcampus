// Many small things of one shape over the whole city (houses.ts, trees.ts), from a file sorted by 1.5 km block and, in each, by size, largest first
// (scripts/fetch_city_buildings.py, fetch_city_land.py). A block is one draw call, of as many of its things as are some pixels large from the camera.
import * as THREE from "three";
import { NO_AO } from "../../../frame/layers.ts";

/** m: the files' blocks. */
const BLOCK = 1500;
/** Drawn while this large or larger over its distance: some 4 pixels on a desktop screen, and from the ground, where what is nearer hides all but the
 *  tall ones, 10. Eye heights (m) between the two. */
const SEEN = { above: 0.004, below: 0.01, from: 25, to: 140 };

export interface Block {
  /** Per thing: x, z (quarter m), the ground under it (dm) and five numbers of its own. */
  at: Int16Array;
  /** How large they are, m, largest first. */
  sizes: Float32Array;
  box: THREE.Box3;
}
/** Each record of the file as its five numbers, and how high it is and how large (m); y: the ground's height. */
export function readBlocks(buf: ArrayBuffer, bytes: number, y: (x: number, z: number) => number, read: (v: DataView, o: number) => { own: number[]; high: number; size: number }): Block[] {
  const v = new DataView(buf), n = buf.byteLength / bytes, out: Block[] = [], p = new THREE.Vector3();
  const key = (i: number) => Math.floor(v.getInt16(i * bytes, true) / 4 / BLOCK) + 1000 * Math.floor(v.getInt16(i * bytes + 2, true) / 4 / BLOCK);
  for (let i = 0; i < n; ) {
    let end = i + 1;
    while (end < n && key(end) === key(i)) end++;
    const at = new Int16Array((end - i) * 8), sizes = new Float32Array(end - i), box = new THREE.Box3();
    for (let k = 0; i < end; i++, k++) {
      const x = v.getInt16(i * bytes, true), z = v.getInt16(i * bytes + 2, true), ground = y(x / 4, z / 4), { own, high, size } = read(v, i * bytes);
      at.set([x, z, ground * 10, ...own], k * 8);
      sizes[k] = size;
      box.expandByPoint(p.set(x / 4, ground, z / 4)).expandByPoint(p.setY(ground + high));
    }
    out.push({ at, sizes, box: box.expandByScalar(60) }); // the longest mall's half
  }
  return out;
}

/** How many of the sizes, largest first, are at least `least`. */
export function atLeast(sizes: ArrayLike<number>, least: number) {
  let lo = 0, hi = sizes.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sizes[mid] >= least) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** What every thing looks like. With `near`: that many of its index draw a finer one for the blocks within so many m, the rest a plain one. */
export interface Shape { g: THREE.BufferGeometry; near?: number; within?: number }

/** The blocks as meshes: `shape` once per thing, which mat's shader places by cityAt and cityOwn. */
export function blockMeshes(blocks: Block[], { g: shape, near = 0, within = 0 }: Shape, mat: THREE.Material, name: string) {
  const eye = new THREE.Vector3();
  return blocks.map(({ at, sizes, box }) => {
    const g = new THREE.InstancedBufferGeometry(), data = new THREE.InstancedInterleavedBuffer(at, 8);
    for (const k of Object.keys(shape.attributes)) g.setAttribute(k, shape.attributes[k]);
    g.setIndex(shape.index).setAttribute("cityAt", new THREE.InterleavedBufferAttribute(data, 4, 0)).setAttribute("cityOwn", new THREE.InterleavedBufferAttribute(data, 4, 4));
    g.boundingBox = box;
    g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = Object.assign(new THREE.Mesh(g, mat), { name });
    m.layers.set(NO_AO); // past its clip box
    m.onBeforeRender = (_r, _s, camera) => {
      const far = box.distanceToPoint(eye.setFromMatrixPosition(camera.matrixWorld)), { above, below, from, to } = SEEN;
      if (far < within) g.setDrawRange(0, near);
      else g.setDrawRange(near, Infinity);
      g.instanceCount = atLeast(sizes, far * THREE.MathUtils.lerp(below, above, THREE.MathUtils.smoothstep(eye.y, from, to)));
    };
    return m;
  });
}
