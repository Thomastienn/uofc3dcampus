import * as THREE from "three";

/** The campus shadow atlas is cached between sun changes. A translucent footprint
 * follows the player even when moving shadows would require rendering the entire campus again. */
export function contactShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!, fade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(20,16,32,0.62)");
  fade.addColorStop(0.48, "rgba(20,16,32,0.36)");
  fade.addColorStop(1, "rgba(20,16,32,0)");
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(canvas);
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.95).rotateX(-Math.PI / 2), material);
  function place(x: number, y: number, z: number, terrain: ((x: number, z: number) => number) | null) {
    mesh.position.set(x, y + 0.045, z);
    // Follow the slope so the uphill half of the shadow stays above the paving.
    mesh.rotation.x = terrain ? Math.atan(terrain(x, z - 0.5) - terrain(x, z + 0.5)) : 0;
    mesh.rotation.z = terrain ? Math.atan(terrain(x + 0.5, z) - terrain(x - 0.5, z)) : 0;
  }
  return { mesh, place, dispose() { mesh.geometry.dispose(); map.dispose(); material.dispose(); } };
}
