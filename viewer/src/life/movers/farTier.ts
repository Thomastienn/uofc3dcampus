import * as THREE from "three";

const CLOSE = 45;

/** Draw im, a fleet its caller goes on filling, as two: near the camera its own model, past `until` m the plainer `far` one.
 *  A finer model in im.userData.fine, if any, takes those within CLOSE m.
 *  movers.ts sorts the copies before each frame; im itself only keeps them. Copies scaled to nothing are left out. */
export function farTier(im: THREE.InstancedMesh, far: THREE.BufferGeometry, until: number) {
  const n = im.instanceMatrix.count;
  const parts = [im.geometry, far, im.geometry].map((geo) => {
    const part = new THREE.InstancedMesh(geo, im.material, n);
    part.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    part.frustumCulled = false;
    part.layers.mask = im.layers.mask;
    return part;
  });
  const [near, rest, fine] = parts;
  im.layers.disableAll();
  im.add(...parts);
  im.userData.sort = (eye: THREE.Vector3) => {
    (near.geometry = im.geometry), (fine.geometry = im.userData.fine ?? im.geometry); // a level change swaps them
    for (const part of parts) (part.material = im.material), (part.count = 0);
    const m = im.instanceMatrix.array, c = im.instanceColor?.array;
    for (let i = 0; i < im.count; i++) {
      const o = 16 * i;
      if (!m[o] && !m[o + 1] && !m[o + 2]) continue;
      const d = Math.hypot(m[o + 12] - eye.x, m[o + 13] - eye.y, m[o + 14] - eye.z), to = d >= until ? rest : d < CLOSE && im.userData.fine ? fine : near, k = to.count++;
      for (let j = 0; j < 16; j++) to.instanceMatrix.array[16 * k + j] = m[o + j];
      if (!c) continue;
      to.instanceColor ??= new THREE.InstancedBufferAttribute(new Float32Array(3 * n), 3).setUsage(THREE.DynamicDrawUsage);
      for (let j = 0; j < 3; j++) to.instanceColor.array[3 * k + j] = c[3 * i + j];
    }
    for (const part of parts) for (const a of [part.instanceMatrix, part.instanceColor]) {
      if (!a || !part.count) continue;
      a.clearUpdateRanges();
      a.addUpdateRange(0, part.count * a.itemSize);
      a.needsUpdate = true;
    }
  };
  return im;
}
