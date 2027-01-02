// Lamplight after dark (life/light/night.ts): one map of how much light the street lamps throw on each square metre of campus, read by
// every outdoor surface under the lamp's head: paving, lawns, cars, trunks and walls alike. No real lights, nothing drawn over the ground.
import * as THREE from "three";
import { BASE, RECT, SPAN } from "../../../../city/web/src/night.glsl.js";
import type { Stage } from "../../stage";

/** How far a lamp reaches, in heights of its head. */
const REACH = 4;
/** Adds a lamp h metres over the ground at x, z, its head at world y, to the map (light and head height, a byte each). Two lamps
 *  over one spot fill what the first left dark, so light levels off however many overlap. */
export function shine(map: Uint8Array, x: number, z: number, y: number, h: number) {
  const [x0, z0, w, d] = RECT, r = h * REACH, head = Math.round(((y - BASE) / SPAN) * 255);
  for (let j = Math.max(0, Math.floor(z - r - z0)); j < Math.min(d, z + r - z0); j++)
    for (let i = Math.max(0, Math.floor(x - r - x0)); i < Math.min(w, x + r - x0); i++) {
      const at = Math.hypot(x0 + i + 0.5 - x, z0 + j + 0.5 - z) / h;
      if (at >= REACH) continue;
      const e = (0.75 / (1 + at * at)) * (1 - at / REACH), k = (j * w + i) * 2, was = map[k] / 255;
      map[k] = Math.round((was + e - was * e) * 255);
      map[k + 1] = Math.round(map[k + 1] + ((head - map[k + 1]) * e) / (was + e)); // of two lamps' heights, each as much as it gives light
    }
}

/** Where the lens is in the model: the centroid of its warm-white vertices (see night.ts lens), else the top of the model. */
function lensOf(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position"), col = geo.getAttribute("color");
  const c = new THREE.Vector3();
  let n = 0;
  for (let i = 0; col && i < col.count; i++)
    if (col.getX(i) > 0.7 && col.getY(i) > 0.8 * col.getX(i) && col.getZ(i) < col.getX(i) * 0.95) c.add(new THREE.Vector3().fromBufferAttribute(pos, i)), n++;
  if (n) return c.divideScalar(n);
  geo.computeBoundingBox();
  return new THREE.Vector3(0, geo.boundingBox!.max.y, 0);
}

const map = new THREE.DataTexture(new Uint8Array(RECT[2] * RECT[3] * 2), RECT[2], RECT[3], THREE.RGFormat);
map.minFilter = map.magFilter = THREE.LinearFilter;
const unlit = new THREE.DataTexture(new Uint8Array(4), 1, 1);
map.needsUpdate = unlit.needsUpdate = true;
let shown = () => true;
/** The map, or no light while the lamps are switched off (Street furniture in Settings). */
export const lampU = { cfLampMap: { get value() { return shown() ? map : unlit; } } };

/** Adds url's lamps to the map, once: the tier swap moves no lamp. heads: told where each lens is (x, y, z). */
export function lampLight(st: Stage, heads: (at: number[]) => void) {
  shown = () => st.part("furniture").visible;
  const done = new Set<string>();
  const m = new THREE.Matrix4(), p = new THREE.Vector3();
  return (url: string, ims: (THREE.InstancedMesh | THREE.BatchedMesh)[]) => {
    if (done.has(url) || !ims.length) return;
    done.add(url);
    const at = lensOf(ims[0].geometry), all: number[] = [];
    for (const im of ims)
      for (let j = 0, n = im instanceof THREE.BatchedMesh ? im.instanceCount : im.count; j < n; j++) {
        im.getMatrixAt(j, m);
        p.copy(at).applyMatrix4(m);
        all.push(p.x, p.y, p.z);
        shine(map.image.data as Uint8Array, p.x, p.z, p.y, Math.max(p.y - st.y(p.x, p.z), 2));
      }
    map.needsUpdate = true;
    heads(all);
    st.redraw();
  };
}
