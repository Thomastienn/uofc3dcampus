// Where the map's water is, told by its colour as the shaders do (life/nature/kinds.ts): it is no mesh of its own, and High keeps the last picture
// for it to mirror only while some is near the view (frame/passes.ts).
import * as THREE from "three";

/** A fill is water by its colour, 0..1: blue over red by more than BLUE, and no darker than PALE, as a deeper blue is the paint of an accessible parking space. */
export const BLUE = 0.15, PALE = 0.45;
export const isWater = (r: number, g: number, b: number) => b - r > BLUE && b >= g && g > PALE;

/** The box round the water corners of a fill (int16 and uint8, as drawn), in its own -1..1 units; null without any. */
export function waterIn(pos: Int16Array, col: Uint8Array): THREE.Box3 | null {
  const box = new THREE.Box3(), p = new THREE.Vector3();
  for (let i = 0; i < col.length; i += 3) if (isWater(col[i] / 255, col[i + 1] / 255, col[i + 2] / 255)) box.expandByPoint(p.set(pos[i], pos[i + 1], pos[i + 2]).divideScalar(32767));
  return box.isEmpty() ? null : box;
}

/** m from the camera past which water is a pixel or two high, or seen from too steep to mirror, or in the haze (the reservoir, 10 km off). */
const FAR = 4000;
const view = new THREE.Matrix4(), seen = new THREE.Frustum(), wide = new THREE.Matrix4(), at = new THREE.Box3(), eye = new THREE.Vector3();
/** Some of these meshes' water may show to the camera, or will as it turns on: the view counts as half as wide again. */
export function waterNear(meshes: THREE.Object3D[], camera: THREE.PerspectiveCamera) {
  wide.copy(camera.projectionMatrix);
  for (const i of [0, 4, 8, 12, 1, 5, 9, 13]) wide.elements[i] /= 1.5;
  seen.setFromProjectionMatrix(view.multiplyMatrices(wide, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
  eye.setFromMatrixPosition(camera.matrixWorld);
  return meshes.some((m) => {
    for (let o: THREE.Object3D | null = m; o; o = o.parent) if (!o.visible) return false;
    at.copy(m.userData.water as THREE.Box3).applyMatrix4(m.matrixWorld);
    return at.distanceToPoint(eye) < FAR && seen.intersectsBox(at);
  });
}
