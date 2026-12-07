// Per-frame work three redoes for things that did not change, skipped: matrix recomposing and BatchedMesh culling.
import * as THREE from "three";

// three recomposes every object's matrix and its world matrix on each render. Most of the scene never moves, so compose only when
// position, rotation or scale changed since the last time; add() flags the child, as an unchanged parent no longer redoes its children.
// shortcut: patches three's Object3D for the whole app; a matrix written by hand on an object that still auto-updates now stays
// (three used to overwrite it). Recheck on a three upgrade.
const compose = THREE.Object3D.prototype.updateMatrix, add = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.updateMatrix = function (this: THREE.Object3D & { pose?: Float64Array }) {
  const { position: p, quaternion: q, scale: s } = this, k = (this.pose ??= new Float64Array(10).fill(NaN));
  if (k[0] === p.x && k[1] === p.y && k[2] === p.z && k[3] === q.x && k[4] === q.y && k[5] === q.z && k[6] === q.w && k[7] === s.x && k[8] === s.y && k[9] === s.z) return;
  (k[0] = p.x), (k[1] = p.y), (k[2] = p.z), (k[3] = q.x), (k[4] = q.y), (k[5] = q.z), (k[6] = q.w), (k[7] = s.x), (k[8] = s.y), (k[9] = s.z);
  compose.call(this);
};
THREE.Object3D.prototype.add = function (this: THREE.Object3D, ...objs: THREE.Object3D[]) {
  for (const o of objs) o.matrixWorldNeedsUpdate = true;
  return add.apply(this, objs);
};

/** BatchedMesh culls and sorts every instance on each render (twice a frame on high: the frame, then AO's depth pass). Do it only
 *  when the view or an instance changed; the draw lists it built last time stay valid until then. */
export function cullOnChange(b: THREE.BatchedMesh) {
  const seen = new THREE.Matrix4(), vp = new THREE.Matrix4();
  let was: boolean | undefined;
  const update = b.onBeforeRender, shadow = b.onBeforeShadow, setMatrixAt = b.setMatrixAt;
  // setMatrixAt moves an instance without flagging it, unlike show, hide and geometry swaps
  const flags = b as unknown as { _visibilityChanged: boolean };
  b.setMatrixAt = (i, m) => ((flags._visibilityChanged = true), setMatrixAt.call(b, i, m));
  // onBeforeShadow runs _updateDrawParameters with shadowCamera, overwriting the main camera's draw lists
  b.onBeforeShadow = (renderer, object, camera, shadowCamera, geometry, depthMaterial, group) => {
    seen.elements[0] = NaN;
    shadow.call(b, renderer, object, camera, shadowCamera, geometry, depthMaterial, group);
  };
  b.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(b.matrixWorld);
    // transparent sorts back to front, opaque front to back
    if (!flags._visibilityChanged && was === material.transparent && vp.equals(seen)) return;
    seen.copy(vp);
    was = material.transparent;
    update.call(b, renderer, scene, camera, geometry, material, group);
  };
}
