// The 2D map seen flat: the camera's perspective eased into an orthographic view the same size at the map target, so tall
// buildings stop leaning out from the middle of the screen. The camera itself stays put, so what reads its distance (tags,
// fog, prop detail) works as in 3D.
import * as THREE from "three";

/** t: how flat, 0 perspective to 1 orthographic; d: the distance (m) at which both show the same size. Set by topDown.ts. */
export const flat = { t: 0, d: 1 };

const o = new THREE.Matrix4();
/** Ease cam's just-updated perspective projection flat by flat.t. Rows x and y already match an orthographic view sized at d;
 *  w goes from the depth to d, and z to the orthographic depth (cam's own depth convention, standard or reversed). */
export function flatten(cam: THREE.PerspectiveCamera) {
  const { t, d } = flat;
  if (!t) return;
  o.makeOrthographic(-1, 1, 1, -1, cam.near, cam.far, cam.coordinateSystem, cam.reversedDepth);
  const p = cam.projectionMatrix.elements, q = o.elements;
  for (const i of [2, 6, 10, 14, 3, 7, 11, 15]) p[i] += (d * q[i] - p[i]) * t;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}

const b = new THREE.Vector3(), fwd = new THREE.Vector3();
/** The ray through ndc x, y, forward from the plane through cam that faces its way, for flat and perspective views alike
 *  (Raycaster.setFromCamera starts a perspective camera's rays at its position, which a flat view's do not pass through). */
export function pixelRay(cam: THREE.Camera, x: number, y: number, ray: THREE.Ray) {
  // ndc depths 0.25 and 0.75 are both in front of the camera, for standard and reversed depth alike
  ray.origin.set(x, y, 0.25).unproject(cam);
  ray.direction.subVectors(b.set(x, y, 0.75).unproject(cam), ray.origin).normalize();
  if (ray.direction.dot(cam.getWorldDirection(fwd)) < 0) ray.direction.negate();
  // back to the camera: in a flat view those depths are kilometres off, under the ground
  ray.origin.addScaledVector(ray.direction, b.setFromMatrixPosition(cam.matrixWorld).sub(ray.origin).dot(fwd) / ray.direction.dot(fwd));
  return ray;
}
