// Per-frame work three redoes for things that did not change, skipped: matrix recomposing and BatchedMesh culling.
import * as THREE from "three";
import { drawnFlat } from "./camera/flat.ts";

// three recomposes every object's matrix and its world matrix on each render. Most of the scene never moves, so compose only when
// position, rotation or scale changed since the last time; add() flags the child, as an unchanged parent no longer redoes its children.
// shortcut: patches three's Object3D for the whole app; a matrix written by hand on an object that still auto-updates now stays
// (three used to overwrite it). Recheck on a three upgrade.
const compose = THREE.Object3D.prototype.updateMatrix, { add, remove } = THREE.Object3D.prototype;
THREE.Object3D.prototype.updateMatrix = function (this: THREE.Object3D & { pose?: Float64Array }) {
  const { position: p, quaternion: q, scale: s } = this, k = (this.pose ??= new Float64Array(10).fill(NaN));
  if (k[0] === p.x && k[1] === p.y && k[2] === p.z && k[3] === q.x && k[4] === q.y && k[5] === q.z && k[6] === q.w && k[7] === s.x && k[8] === s.y && k[9] === s.z) return;
  (k[0] = p.x), (k[1] = p.y), (k[2] = p.z), (k[3] = q.x), (k[4] = q.y), (k[5] = q.z), (k[6] = q.w), (k[7] = s.x), (k[8] = s.y), (k[9] = s.z);
  compose.call(this);
};
THREE.Object3D.prototype.add = function (this: THREE.Object3D, ...objs: THREE.Object3D[]) {
  for (const o of objs) o.matrixWorldNeedsUpdate = true;
  changes++;
  return add.apply(this, objs);
};
THREE.Object3D.prototype.remove = function (this: THREE.Object3D, ...objs: THREE.Object3D[]) {
  changes++;
  return remove.apply(this, objs);
};
let changes = 0;
/** Counts the objects joining and leaving any scene graph: a list made by walking one stays good while this stays the same. */
export const treeChanges = () => changes;

/** BatchedMesh culls and sorts every instance on each render. Do it only
 *  when the view or an instance changed; the draw lists it built last time stay valid until then.
 *  `tops`: per geometry, how many of its first indices are all that shows from straight above: on the flat 2D map (camera/flat.ts) only those are drawn.
 *  `near`: how many of a geometry's `all` indices to draw in perspective from `away` m, `slope` being the camera's 1 / tan(half its angle of view). */
export function cullOnChange(b: THREE.BatchedMesh, tops?: Uint32Array, near?: Near) {
  cullFlat(b, tops, near);
  const seen = new THREE.Matrix4(), vp = new THREE.Matrix4();
  let was: boolean | undefined, wasFlat = false;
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
    // post.ts shifts the camera by under a pixel each frame, which is no new view
    vp.multiplyMatrices(camera.userData.unshifted ?? camera.projectionMatrix, camera.matrixWorldInverse).multiply(b.matrixWorld);
    // transparent sorts back to front, opaque front to back
    if (!flags._visibilityChanged && was === material.transparent && wasFlat === drawnFlat.value && vp.equals(seen)) return;
    seen.copy(vp);
    wasFlat = drawnFlat.value;
    was = material.transparent;
    update.call(b, renderer, scene, camera, geometry, material, group);
  };
}

type Near = (geometry: number, all: number, away: number, slope: number) => number;
/** What cullFlat takes over from BatchedMesh (recheck on a three upgrade). */
interface Internals {
  _instanceInfo: { visible: boolean; active: boolean; geometryIndex: number }[];
  _geometryInfo: { start: number; count: number }[];
  _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number; _multiDrawBytesPerElement: number; _mergedDrawCount: number;
  _indirectTexture: THREE.DataTexture;
  _visibilityChanged: boolean;
  _updateDrawParameters(camera: THREE.Camera & { reversedDepth: boolean }, geometry: THREE.BufferGeometry, material: THREE.Material): void;
}
const frustum = new THREE.Frustum(), mat = new THREE.Matrix4(), ball = new THREE.Sphere(), forward = new THREE.Vector3(), spot = new THREE.Vector3(), planes = new Float64Array(24);

/** BatchedMesh works out every instance's bounds in its frame again on each cull, three matrix and object reads apiece. Keep them in a
 *  flat array until the instance moves or takes another geometry, and send the draw list to the GPU only when it differs. The lists
 *  come out the same as three's. */
function cullFlat(b: THREE.BatchedMesh, tops?: Uint32Array, near?: Near) {
  const t = b as unknown as Internals, n = b.maxInstanceCount, { setMatrixAt, setGeometryIdAt } = b;
  const balls = new Float64Array(4 * n).fill(NaN), depth = new Float64Array(n); // x, y, z, r (NaN: work it out)
  const order: number[] = [];
  b.setMatrixAt = (i, m) => ((balls[4 * i + 3] = NaN), setMatrixAt.call(b, i, m));
  b.setGeometryIdAt = (i, g) => ((balls[4 * i + 3] = NaN), setGeometryIdAt.call(b, i, g));
  t._updateDrawParameters = (camera, geometry, material) => {
    const { _instanceInfo: info, _geometryInfo: geos, _multiDrawStarts: starts, _multiDrawCounts: counts, _indirectTexture: texture } = t;
    const list = texture.image.data as Uint32Array, bytes = geometry.index?.array.BYTES_PER_ELEMENT ?? 1, sort = b.sortObjects;
    frustum.setFromProjectionMatrix(mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(b.matrixWorld), camera.coordinateSystem, camera.reversedDepth);
    frustum.planes.forEach(({ normal: v, constant }, k) => ((planes[4 * k] = v.x), (planes[4 * k + 1] = v.y), (planes[4 * k + 2] = v.z), (planes[4 * k + 3] = constant)));
    if (sort) forward.set(0, 0, -1).transformDirection(camera.matrixWorld).transformDirection(mat.copy(b.matrixWorld).invert());
    order.length = 0;
    next: for (let i = 0; i < info.length; i++) {
      if (!info[i].visible || !info[i].active) continue;
      const o = 4 * i;
      if (balls[o + 3] !== balls[o + 3]) {
        b.getBoundingSphereAt(info[i].geometryIndex, ball)!.applyMatrix4(b.getMatrixAt(i, mat) as THREE.Matrix4);
        (balls[o] = ball.center.x), (balls[o + 1] = ball.center.y), (balls[o + 2] = ball.center.z), (balls[o + 3] = ball.radius);
      }
      const x = balls[o], y = balls[o + 1], z = balls[o + 2], r = -balls[o + 3];
      for (let p = 0; p < 24; p += 4) if (planes[p] * x + planes[p + 1] * y + planes[p + 2] * z + planes[p + 3] < r) continue next;
      if (sort) depth[i] = x * forward.x + y * forward.y + z * forward.z;
      order.push(i);
    }
    if (sort) order.sort(material.transparent ? (p, q) => depth[q] - depth[p] : (p, q) => depth[p] - depth[q]);
    let differs = !texture.version; // the first list always goes: the GPU has none, not even the zeros the array starts with
    const eye = near && (camera as Partial<THREE.PerspectiveCamera>).isPerspectiveCamera ? spot.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(mat.copy(b.matrixWorld).invert()) : null;
    for (let k = 0; k < order.length; k++) {
      const i = order[k], o = 4 * i, id = info[i].geometryIndex, g = geos[id];
      (starts[k] = g.start * bytes), (counts[k] = tops && drawnFlat.value ? tops[id] : g.count);
      if (eye) counts[k] = near!(id, g.count, Math.hypot(balls[o] - eye.x, balls[o + 1] - eye.y, balls[o + 2] - eye.z) - balls[o + 3], camera.projectionMatrix.elements[5]);
      if (list[k] !== i) (list[k] = i), (differs = true);
    }
    if (differs) texture.needsUpdate = true;
    (t._multiDrawCount = order.length), (t._mergedDrawCount = 0), (t._multiDrawBytesPerElement = bytes), (t._visibilityChanged = false);
  };
}
