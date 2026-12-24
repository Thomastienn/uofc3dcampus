// Map picking for person drops and the dev GPS preview.
import * as THREE from "three";
import { pixelRay } from "../camera/flat.ts";

const level = new THREE.Plane(new THREE.Vector3(0, 1, 0));

/** The terrain point under a click on `el`, or null off the horizon. No mesh raycast: mesh.ts frees vertex arrays after upload. */
export function groundAt(e: MouseEvent, el: HTMLElement, camera: THREE.Camera, groundY: (x: number, z: number) => number, ray = new THREE.Ray()) {
  const r = el.getBoundingClientRect();
  pixelRay(camera, ((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1, ray);
  const at = new THREE.Vector3();
  level.constant = 0;
  // a few steps onto the hills: hit a flat plane, lift it to the terrain height there, hit again
  for (let i = 0; i < 4; i++) {
    if (!ray.intersectPlane(level, at)) return null;
    level.constant = -groundY(at.x, at.z);
  }
  return at;
}
