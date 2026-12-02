// ?dev shift-click: the ground point under the pointer, where main.ts puts a faked GPS fix.
import * as THREE from "three";

const ray = new THREE.Raycaster();
const level = new THREE.Plane(new THREE.Vector3(0, 1, 0));

/** The ground (terrain and land) under a click on `el`; off its edge, the y = 0 plane. */
export function groundAt(e: MouseEvent, el: HTMLElement, camera: THREE.Camera, ground: THREE.Object3D) {
  const r = el.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  return ray.intersectObject(ground, true)[0]?.point ?? ray.ray.intersectPlane(level, new THREE.Vector3());
}
