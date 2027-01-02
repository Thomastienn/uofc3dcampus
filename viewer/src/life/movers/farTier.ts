import * as THREE from "three";

const CLOSE = 45;

/** m a copy may be out of the camera's view and still be drawn. */
const MARGIN = 2;
const view = new THREE.Matrix4(), frustum = new THREE.Frustum(), ball = new THREE.Sphere();

/** How far from its copy's place a model reaches, m. */
function reach(g: THREE.BufferGeometry) {
  if (!g.boundingSphere) g.computeBoundingSphere();
  return g.boundingSphere!.center.length() + g.boundingSphere!.radius;
}

/** Draw im, a fleet its caller goes on filling, as two: near the camera its own model, past `until` m the plainer `far` one.
 *  A finer model in im.userData.fine, if any, takes those within CLOSE m.
 *  The copies are sorted in each frame, once the camera is where it is drawn from; im itself only keeps them. Those scaled to nothing or out of
 *  the camera's view are left out: a fleet throws no shadow into it. */
export function farTier(im: THREE.InstancedMesh, far: THREE.BufferGeometry, until: number, camera: THREE.Camera) {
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
  const sort = () => {
    camera.updateMatrixWorld();
    const eye = ball.center.setFromMatrixPosition(camera.matrixWorld), ex = eye.x, ey = eye.y, ez = eye.z;
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    (near.geometry = im.geometry), (fine.geometry = im.userData.fine ?? im.geometry); // a level change swaps them
    for (const part of parts) (part.material = im.material), (part.count = 0);
    const long = Math.max(...parts.map((p) => reach(p.geometry)));
    const m = im.instanceMatrix.array, c = im.instanceColor?.array;
    for (let i = 0; i < im.count; i++) {
      const o = 16 * i;
      if (!m[o] && !m[o + 1] && !m[o + 2]) continue;
      ball.radius = long * Math.hypot(m[o], m[o + 1], m[o + 2]) + MARGIN;
      if (!frustum.intersectsSphere((ball.center.set(m[o + 12], m[o + 13], m[o + 14]), ball))) continue;
      const d = Math.hypot(m[o + 12] - ex, m[o + 13] - ey, m[o + 14] - ez), to = d >= until ? rest : d < CLOSE && im.userData.fine ? fine : near, k = to.count++;
      for (let j = 0; j < 16; j++) to.instanceMatrix.array[16 * k + j] = m[o + j];
      if (!c) continue;
      to.instanceColor ??= new THREE.InstancedBufferAttribute(new Float32Array(3 * n), 3).setUsage(THREE.DynamicDrawUsage);
      for (let j = 0; j < 3; j++) to.instanceColor.array[3 * k + j] = c[3 * i + j];
    }
    for (const part of parts) part.visible = part.count > 0; // once a frame, before any picture is drawn: a side picture (light/surroundLight.ts) hides them after this and puts them back
    for (const part of parts) for (const a of [part.instanceMatrix, part.instanceColor]) {
      if (!a || !part.count) continue;
      a.clearUpdateRanges();
      a.addUpdateRange(0, part.count * a.itemSize);
      a.needsUpdate = true;
    }
  };
  // the scene's turn for its matrices comes after all that moves the camera, and before three looks for what to draw
  im.updateMatrixWorld = (force) => {
    if (im.parent?.visible) sort();
    THREE.InstancedMesh.prototype.updateMatrixWorld.call(im, force);
  };
  return im;
}
