// ?dev shift-click: the ground point under the pointer, where main.ts puts a faked GPS fix.
import * as THREE from "three";

const ray = new THREE.Raycaster();
const level = new THREE.Plane(new THREE.Vector3(0, 1, 0));

/** The terrain point under a click on `el`, or null off the horizon. No mesh raycast: mesh.ts frees vertex arrays after upload. */
export function groundAt(e: MouseEvent, el: HTMLElement, camera: THREE.Camera, groundY: (x: number, z: number) => number) {
  const r = el.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const at = new THREE.Vector3();
  level.constant = 0;
  // a few steps onto the hills: hit a flat plane, lift it to the terrain height there, hit again
  for (let i = 0; i < 4; i++) {
    if (!ray.ray.intersectPlane(level, at)) return null;
    level.constant = -groundY(at.x, at.z);
  }
  return at;
}
