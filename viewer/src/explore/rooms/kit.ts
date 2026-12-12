import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { furniture } from "./furniture";

export type RoomKit = ReturnType<typeof roomKit>;

/** Metres, right handed, Y up. Bake static pieces into one vertex-coloured mesh. */
export function roomKit() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd0edff);
  const sun = new THREE.DirectionalLight(0xfff2da, 1.2);
  sun.position.set(3, 6, 4);
  scene.add(new THREE.HemisphereLight(0xf5faff, 0xffe1cc, 2), sun);
  const pieces: THREE.BufferGeometry[] = [];
  const world = furniture();

  function piece(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, yaw: number) {
    g.rotateY(yaw).translate(x, y, z);
    const tint = new THREE.Color(color), n = g.attributes.position.count, colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) tint.toArray(colors, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    pieces.push(g);
  }

  function text(label: string, color: number, x: number, y: number, z: number, width: number, height: number, yaw = 0) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(2048, Math.max(128, Math.round(96 * width / height)));
    canvas.height = 96;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#" + new THREE.Color(color).getHexString();
    c.font = "bold 80px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(label, canvas.width / 2, 48, canvas.width);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    panel.rotation.y = yaw;
    panel.position.set(x, y, z);
    scene.add(panel);
  }

  function finish() {
    if (pieces.length) {
      const g = mergeGeometries(pieces);
      pieces.length = 0;
      scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
    }
    const shadows = world.shadows();
    if (shadows) scene.add(shadows);
    return scene;
  }

  function dispose() {
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Points)) return;
      o.geometry.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
      for (const m of [o.material].flat()) {
        for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
        m.dispose();
      }
    });
    scene.clear();
  }

  return {
    box: (color: number, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) =>
      piece(new THREE.BoxGeometry(w, h, d), color, x, y, z, yaw),
    cylinder: (color: number, x: number, y: number, z: number, r: number, h: number, segments = 16) =>
      piece(new THREE.CylinderGeometry(r, r, h, segments), color, x, y, z, 0),
    add: (o: THREE.Object3D) => { scene.add(o); },
    block: world.block, text, finish, dispose, world,
  };
}
