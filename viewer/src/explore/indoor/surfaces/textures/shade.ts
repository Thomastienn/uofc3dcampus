// The light of a walked storey as a map over its floor and ceiling: brighter under the lamps, darker along the walls.
import * as THREE from "three";
import type { Steps } from "../../../../paced.ts";
import type { Fixture } from "../../lighting";
import { distances } from "../../raster.ts";

/** Half as wide as each strip of shade along a wall, metres; they add up towards it. */
const STRIPS = [1.1, 0.74, 0.47, 0.28, 0.16].map((width) => width / 2);

/** `x`, `z`: the corner of the square of `span` metres it covers. */
export function* occlusion(walls: Float32Array, x: number, z: number, span: number, lights: Fixture[]): Steps<THREE.DataTexture> {
  const size = Math.min(1024, Math.ceil(span * 10)), scale = size / span, light = new Float32Array(size * size).fill(lights.length ? 0xa9 : 255);
  yield;
  let done = 0;
  for (const l of lights) {
    const r = (1.6 + l.length * 0.65) * scale, cx = (l.x - x) * scale - 0.5, cz = (l.z - z) * scale - 0.5;
    for (let j = Math.max(0, Math.ceil(cz - r)); j <= Math.min(size - 1, cz + r); j++) for (let k = Math.max(0, Math.ceil(cx - r)); k <= Math.min(size - 1, cx + r); k++) {
      const d = Math.sqrt((k - cx) ** 2 + (j - cz) ** 2), at = j * size + k;
      if (d < r) light[at] += (255 - light[at]) * (1 - d / r);
      done++;
    }
    if (done > 2e4) done = 0, yield;
  }
  const near = new Float32Array(size * size).fill(Infinity), data = new Uint8Array(size * size);
  yield* distances({ w: size, h: size, x0: x, z0: z, scale }, walls, STRIPS[0] + 1 / scale, (i, d) => { if (d < near[i]) near[i] = d; });
  const reach = STRIPS[0] * scale + 1;
  /** What is left of the light, by the 32nds of a pixel to the wall. */
  const left = Float32Array.from({ length: 32 * Math.ceil(reach) + 1 }, (_, i) => STRIPS.reduce((v, half) => v * (1 - 0.18 * Math.max(0, Math.min(1, half * scale - i / 32 + 0.5))), 1));
  for (let j = 0; j < size; j++) {
    for (let k = 0, at = j * size, to = (size - 1 - j) * size; k < size; k++, at++, to++) { // a texture's first row is its lowest
      data[to] = light[at] * (near[at] < reach ? left[Math.round(32 * near[at])] : 1) + 0.5;
    }
    if (j % 100 === 99) yield;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.channel = 1;
  t.needsUpdate = true;
  return t;
}
