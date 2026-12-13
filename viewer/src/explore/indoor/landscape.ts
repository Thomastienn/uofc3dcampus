import * as THREE from "three";
import type { Built, BuiltFloor } from "../../campus/scene";
import { mapLines, type Road } from "../../life/movers/lines";

/** A single ground plane for the view through windows. Keep the actual neighbouring
 * buildings and local path network without drawing the entire outdoor map from inside. */
let roads: Road[] = [], paths: Road[] = [];
mapLines.then((r) => { roads = r.roads; paths = r.paths ?? []; });

export function landscape(b: Built, f: BuiltFloor, away?: THREE.Plane[]) {
  const [x, z] = b.entry.center;
  const width = Math.max(...b.entry.size) + 440;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 768;
  const c = canvas.getContext("2d")!;
  const scale = canvas.width / width;
  c.setTransform(scale, 0, 0, scale, scale * (width / 2 - x), scale * (width / 2 - z));
  c.fillStyle = "#b2c39b";
  c.fillRect(x - width / 2, z - width / 2, width, width);
  c.lineCap = "round";
  function lines(entries: Road[], color: string) {
    c.strokeStyle = color;
    for (const { pts, w } of entries) {
      if (Math.abs(pts[0] - x) + Math.abs(pts[1] - z) > width) continue;
      c.beginPath();
      c.lineWidth = w;
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.stroke();
    }
  }
  lines(roads, "#939892");
  lines(paths, "#dfddd0");
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width), new THREE.MeshLambertMaterial({ map, clippingPlanes: away ?? null, clipIntersection: true }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, -f.group.position.y - 0.8, z);
  f.group.add(mesh);
  return { dispose() {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    map.dispose();
  } };
}
