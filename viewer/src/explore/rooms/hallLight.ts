import * as THREE from "three";
import type { RoomKit } from "./kit";

/** Static pools of daylight and skylight falloff, baked into the tile surface. */
export function tiles({ add }: RoomKit) {
  const canvas = document.createElement("canvas"), px = 48;
  canvas.width = 26 * px;
  canvas.height = 32 * px;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(px, px);
  ctx.translate(13, 16);
  ctx.fillStyle = "#9f9487";
  ctx.fillRect(-13, -16, 26, 32);
  const stone = ["#dbd6ce", "#dfd9d1", "#e0dbd6", "#ded9d1"];
  for (let j = -32; j < 32; j++) for (let i = -26; i < 26; i++) {
    ctx.fillStyle = stone[Math.floor((Math.sin(i * 8.32 + j * 7.13) + 1) * 1.99)];
    ctx.fillRect(i / 2, j / 2, 0.482, 0.482);
  }
  const ambient = ctx.createLinearGradient(-13, 0, 13, 0);
  for (const a of [0, 1]) {
    ambient.addColorStop(a, "#432318aa");
    ambient.addColorStop(0.5 + 0.58 * (a - 0.5), "#64403427");
  }
  ambient.addColorStop(0.5, "#fffefa42");
  ctx.fillStyle = ambient;
  ctx.fillRect(-13, -16, 26, 32);
  const sunlight = ctx.createLinearGradient(0, -16, 0, -3);
  sunlight.addColorStop(0, "#ffffedce");
  sunlight.addColorStop(1, "#ffe8ba00");
  ctx.fillStyle = sunlight;
  ctx.transform(1, 0, -0.39, 1, -0.39 * 16, 0);
  for (let i = -7; i <= 6; i++) {
    ctx.fillRect(i * 1.85, -16, 1.74, 4.75);
    ctx.fillRect(i * 1.85, -11.07, 1.74, 7.9);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  add(new THREE.Mesh(new THREE.PlaneGeometry(26.1, 32.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map })));
}

/** A stylised vista through the atrium windows. Painted sky colour, distant masonry and clipped evergreen silhouettes. */
export function windows({ box, cylinder, block, add }: RoomKit) {
  block(0, -16, 26, 0.2);
  box(0xf7f1df, 0, 0.27, -16, 26, 0.54, 0.16);
  for (let i = -7; i <= 7; i++) box(0xe1d7c3, i * 1.85, 4.25, -16, 0.095, 8.5, 0.19);
  for (const y of [0.57, 2.43, 4.2, 6.37, 8.36]) box(0xe1d7c3, 0, y, -15.98, 26, 0.11, 0.21);
  box(0xe0e6c5, 0, -0.12, -29, 71, 0.2, 27);
  for (const s of [-1, 1]) {
    const x = 6.47 * s;
    for (let i = -1; i <= 1; i++) box(0x2a3846, x + i * 0.91, 1.15, -15.84, 0.108, 2.31, 0.155);
    for (const y of [0.17, 1, 2.3]) box(0x2a3846, x, y, -15.84, 1.92, 0.14, 0.155);
    for (const u of [-0.13, 0.13]) cylinder(0xdcd2b3, x + u, 1.12, -15.73, 0.03, 0.52, 8);
    box(0xb0b9b1, 23 * s, 4.5, -38, 38, 9, 4);
    for (let j = 0; j < 3; j++) {
      box(0x8da2ac, 23 * s, j * 3 + 1.65, -35.96, 38, 1.46, 0.14);
      for (let k = 0; k < 22; k++) box(0xded4bd, (5 + k * 1.74) * s, j * 3 + 1.65, -35.87, 0.22, 1.53, 0.09);
    }
  }
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 8), new THREE.MeshBasicMaterial(), 51);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 17; i++) {
    const x = 2.69 * (i - 8), z = -23 + 3 * Math.sin(i * 3), size = 0.8 + 0.47 * Math.sin(i * 45);
    cylinder(0xa28867, x, 0.6, z, 0.12, 1.42, 6);
    for (let j = 0; j < 3; j++) {
      const r = (1.7 - j * 0.28) * size;
      trees.setMatrixAt(i * 3 + j, matrix.makeScale(r, 3.7 * size, r).setPosition(x, 0.76 + (1.85 + j * 1.28) * size, z));
      trees.setColorAt(i * 3 + j, new THREE.Color([0x639583, 0x78a692, 0x8cbaa0][j]));
    }
  }
  add(trees);
}
